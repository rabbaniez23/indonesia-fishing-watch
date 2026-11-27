"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { GeoJSONSource, Map as MapLibreMap, MapLayerMouseEvent, Popup } from "maplibre-gl";
import { X } from "lucide-react";
import { IconButton } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Heading";
import { StateView } from "@/components/ui/StateView";
import type { CellDetail, MapCellsPayload } from "@/lib/map/cells";
import { MAP_LAYERS, type MapLayerKey } from "@/lib/map/layers";
import { formatHours, formatLatLon } from "@/lib/format";
import type { OceanVarKey } from "@/lib/oseanografi/types";
import type { DensityKey } from "@/lib/viirs/grid";
import { parseOceanParam, syncOceanToUrl, useOceanOverlay } from "./OceanOverlay";
import { parseViirsParam, syncViirsToUrl, useViirsOverlay } from "./ViirsOverlay";
import { useCustomLayersOverlay } from "./CustomLayersOverlay";
import { basemapColors, mapColor, readLength, type MapTheme } from "./map-tokens";
import { cellsToGeoJSON, cellsToPoints, dotRadiusExpression, fillColorExpression, formatValue } from "./map-expressions";
import { MapLegend } from "./MapLegend";
import { MapToolbar } from "./MapToolbar";
import { MapPanel } from "./MapPanel";
import { CellDetailDrawer } from "./CellDetailDrawer";
import { TopLocationsDialog, type TopCellRow } from "./TopLocationsDialog";

const BASEMAP_STYLE: Record<MapTheme, string> = {
  dark: "https://tiles.openfreemap.org/styles/dark",
  light: "https://tiles.openfreemap.org/styles/positron",
};

const MOBILE_MAX_W = 768;

type PanelLimits = { panel: number; drawer: number; minMap: number };
const readPanelLimits = (): PanelLimits => ({
  panel: readLength("--map-panel-width"),
  drawer: readLength("--drawer-width"),
  minMap: readLength("--map-min-width"),
});

export type LayerStatus = {
  key: MapLayerKey;
  status: "ready" | "stale" | "pending" | "failed";
  resultId: string | null;
  error: { code: string; message: string } | null;
};

type MapExplorerProps = {
  region: { id: string; name: string; bbox: [number, number, number, number]; source: string };
  filter: { regionId: string; from: string; to: string; days: number };
  layers: Record<MapLayerKey, LayerStatus>;
  activeLayer: MapLayerKey;
  initialCell: { lat: number; lon: number } | null;
  statusSlot: ReactNode;
  canCreateFinding: boolean;
};

export function MapExplorer({
  region,
  filter,
  layers,
  activeLayer,
  initialCell,
  statusSlot,
  canCreateFinding,
}: MapExplorerProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const rootRef = useRef<HTMLDivElement>(null);
  const mapNode = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const popupRef = useRef<Popup | null>(null);

  const [mapError, setMapError] = useState<string | null>(null);
  const [regionError, setRegionError] = useState(false);
  const [rootWidth, setRootWidth] = useState(1200);
  const [limits, setLimits] = useState<PanelLimits | null>(null);
  const [panelPref, setPanelPref] = useState<boolean | null>(null);
  const [opacity, setOpacity] = useState(0.85);

  const [theme, setTheme] = useState<MapTheme>(() => (searchParams.get("gaya") === "terang" ? "light" : "dark"));
  const viewRef = useRef<{ regionId: string; center: [number, number]; zoom: number } | null>(null);

  const [readyKey, setReadyKey] = useState<string | null>(null);
  const [fetched, setFetched] = useState<{ resultId: string; data: MapCellsPayload | null; error: string | null } | null>(null);
  const [selected, setSelected] = useState<{ lat: number; lon: number } | null>(initialCell);
  const [detailFetch, setDetailFetch] = useState<{ key: string; detail: CellDetail | null; error: boolean } | null>(null);
  const [topLocationsOpen, setTopLocationsOpen] = useState(false);

  const [viirs, setViirs] = useState<DensityKey | null>(() => parseViirsParam(searchParams.get("viirs")));
  const [ocean, setOcean] = useState<OceanVarKey | null>(() => parseOceanParam(searchParams.get("laut")));
  const [oceanOpacity, setOceanOpacity] = useState(0.6);

  const [layerPending, startLayerTransition] = useTransition();
  const [requestedLayer, setRequestedLayer] = useState<MapLayerKey | null>(null);
  const shownLayer = layerPending && requestedLayer ? requestedLayer : activeLayer;
  const layerDef = MAP_LAYERS[activeLayer];
  const layerStatus = layers[activeLayer];
  const isMobile = rootWidth < MOBILE_MAX_W;
  const panelOpen = panelPref ?? !isMobile;
  const setPanelOpen = (open: boolean | ((v: boolean) => boolean)) =>
    setPanelPref(typeof open === "function" ? open(panelOpen) : open);

  // Jika detail sel terbuka di layar medium, panel samping otomatis diminimalkan agar peta tidak terhimpit
  const panelVisible = panelOpen && !(selected && !isMobile && limits && rootWidth - limits.panel - limits.drawer < limits.minMap);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      setRootWidth(entry.contentRect.width);
      setLimits((current) => current ?? readPanelLimits());
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const syncCellToUrl = useCallback((cell: { lat: number; lon: number } | null) => {
    const url = new URL(window.location.href);
    if (cell) url.searchParams.set("cell", `${cell.lat},${cell.lon}`);
    else url.searchParams.delete("cell");
    window.history.replaceState(null, "", url);
  }, []);

  const selectCell = useCallback(
    (cell: { lat: number; lon: number } | null) => {
      setSelected(cell);
      syncCellToUrl(cell);
    },
    [syncCellToUrl],
  );

  const bboxKey = region.bbox.join(",");
  const mapKey = `${region.id}|${bboxKey}|${theme}`;
  const mapReady = readyKey === mapKey;

  function toggleTheme() {
    const next: MapTheme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    const url = new URL(window.location.href);
    if (next === "light") url.searchParams.set("gaya", "terang");
    else url.searchParams.delete("gaya");
    window.history.replaceState(null, "", url);
  }

  // Inisialisasi MapLibre GL
  useEffect(() => {
    let cancelled = false;
    let map: MapLibreMap | null = null;

    (async () => {
      try {
        const maplibre = await import("maplibre-gl");
        maplibre.setWorkerUrl(`/vendor/maplibre-gl-worker-${maplibre.getVersion()}.mjs`);
        if (cancelled || !mapNode.current) return;
        const saved = viewRef.current?.regionId === region.id ? viewRef.current : null;
        map = new maplibre.Map({
          container: mapNode.current,
          style: BASEMAP_STYLE[theme],
          ...(saved
            ? { center: saved.center, zoom: saved.zoom }
            : { bounds: bboxKey.split(",").map(Number) as [number, number, number, number], fitBoundsOptions: { padding: 24 } }),
          maxZoom: 11,
          dragRotate: false,
          pitchWithRotate: false,
          attributionControl: { compact: true },
        });

        map.touchZoomRotate.disableRotation();
        map.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-right");
        map.addControl(new maplibre.FullscreenControl(), "top-right");
        map.addControl(new maplibre.ScaleControl({ unit: "metric" }), "bottom-right");
        popupRef.current = new maplibre.Popup({ closeButton: false, closeOnClick: false, offset: 8, className: "ifw-map-tooltip" });

        map.on("error", (e) => {
          if (e?.error?.message && /style|Failed to fetch/i.test(e.error.message)) setMapError("Basemap tidak dapat dimuat.");
        });

        map.on("moveend", () => {
          if (!map) return;
          const c = map.getCenter();
          viewRef.current = { regionId: region.id, center: [c.lng, c.lat], zoom: map.getZoom() };
        });

        map.on("load", () => {
          if (!map) return;
          const dark = theme === "dark";
          const base = basemapColors(theme);
          const placeholder = mapColor.cellPlaceholder();

          if (!base.sea || !placeholder) {
            setMapError("Warna peta belum termuat. Muat ulang halaman (Ctrl+Shift+R).");
            return;
          }

          if (map.getLayer("water")) map.setPaintProperty("water", "fill-color", base.sea);
          if (map.getLayer("background")) map.setPaintProperty("background", "background-color", base.land);

          if (dark) {
            for (const l of map.getStyle().layers ?? []) {
              if (l.type !== "symbol") continue;
              if (l.id.startsWith("place_") && base.label) map.setPaintProperty(l.id, "text-color", base.label);
              if (l.id === "water_name" && base.labelWater) {
                map.setPaintProperty(l.id, "text-color", base.labelWater);
                map.setPaintProperty(l.id, "text-halo-color", base.sea);
              }
            }
          }

          const firstSymbol = map.getStyle().layers?.find((l) => l.type === "symbol")?.id;
          const empty = { type: "FeatureCollection" as const, features: [] };
          map.addSource("region", { type: "geojson", data: empty });
          map.addSource("cells", { type: "geojson", data: empty });
          map.addSource("cell-points", { type: "geojson", data: empty });

          map.addLayer({ id: "region-fill", type: "fill", source: "region", paint: { "fill-color": base.region, "fill-opacity": dark ? 0.04 : 0.06 } }, firstSymbol);
          map.addLayer({ id: "cells-fill", type: "fill", source: "cells", paint: { "fill-color": placeholder, "fill-opacity": dark ? 0 : 0.85 } }, firstSymbol);

          if (dark) {
            map.addLayer({ id: "cells-glow", type: "circle", source: "cell-points", paint: { "circle-color": placeholder, "circle-blur": 1, "circle-opacity": 0.3 } }, firstSymbol);
            map.addLayer({ id: "cells-dot", type: "circle", source: "cell-points", paint: { "circle-color": placeholder, "circle-opacity": 0.85 } }, firstSymbol);
          }

          map.addLayer({
            id: "cells-hover",
            type: "line",
            source: "cells",
            filter: ["==", ["get", "lat"], -999],
            paint: { "line-color": base.outline, "line-width": 1.5 },
          });

          map.addLayer({
            id: "cells-selected",
            type: "line",
            source: "cells",
            filter: ["==", ["get", "lat"], -999],
            paint: { "line-color": base.arrow, "line-width": 2 },
          });

          map.addLayer({
            id: "region-line",
            type: "line",
            source: "region",
            paint: { "line-color": base.region, "line-width": 1.5, "line-dasharray": [3, 2] },
          });

          mapRef.current = map;
          setReadyKey(mapKey);
        });
      } catch (err) {
        if (!cancelled) setMapError((err as Error).message);
      }
    })();

    return () => {
      cancelled = true;
      setReadyKey(null);
      if (map) map.remove();
      mapRef.current = null;
    };
  }, [region.id, bboxKey, theme, mapKey]);

  // Load batas wilayah
  useEffect(() => {
    if (!mapReady) return;
    const map = mapRef.current;
    if (!map) return;
    let cancelled = false;

    fetch(`/api/regions/${encodeURIComponent(region.id)}/geometry`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((geojson) => {
        if (!cancelled) {
          setRegionError(false);
          (map.getSource("region") as GeoJSONSource | undefined)?.setData(geojson);
        }
      })
      .catch(() => !cancelled && setRegionError(true));

    return () => {
      cancelled = true;
    };
  }, [mapReady, region.id]);

  // Load sel data
  const resultId = layerStatus.status === "ready" || layerStatus.status === "stale" ? layerStatus.resultId : null;
  useEffect(() => {
    if (!resultId) return;
    let cancelled = false;

    fetch(`/api/map/cells/${resultId}`)
      .then(async (r) => {
        const body = await r.json();
        if (!r.ok || !body.ok) throw new Error(body?.error?.message ?? `HTTP ${r.status}`);
        return body.data as MapCellsPayload;
      })
      .then((payload) => !cancelled && setFetched({ resultId, data: payload, error: null }))
      .catch((e: Error) => !cancelled && setFetched({ resultId, data: null, error: e.message }));

    return () => {
      cancelled = true;
    };
  }, [resultId]);

  const data = fetched?.resultId === resultId ? fetched.data : null;
  const dataError = fetched?.resultId === resultId ? fetched.error : null;

  // Render layer sel ke MapLibre
  useEffect(() => {
    if (!mapReady) return;
    const map = mapRef.current;
    if (!map) return;
    const cellsSrc = map.getSource("cells") as GeoJSONSource | undefined;
    const pointsSrc = map.getSource("cell-points") as GeoJSONSource | undefined;
    const dark = theme === "dark";

    if (!data || data.cells.length === 0) {
      const empty = { type: "FeatureCollection" as const, features: [] };
      if (cellsSrc) cellsSrc.setData(empty);
      if (pointsSrc) pointsSrc.setData(empty);
      return;
    }

    const color = fillColorExpression(activeLayer, data.bins, theme);
    if (cellsSrc) cellsSrc.setData(cellsToGeoJSON(data.cells));
    if (pointsSrc && dark) pointsSrc.setData(cellsToPoints(data.cells));

    if (map.getLayer("cells-fill")) {
      map.setPaintProperty("cells-fill", "fill-color", color);
      map.setPaintProperty("cells-fill", "fill-opacity", dark ? 0 : opacity);
    }
    if (dark && map.getLayer("cells-dot")) {
      map.setPaintProperty("cells-dot", "circle-color", color);
      map.setPaintProperty("cells-dot", "circle-opacity", opacity);
      map.setPaintProperty("cells-dot", "circle-radius", dotRadiusExpression(data.bins, 1));
    }
    if (dark && map.getLayer("cells-glow")) {
      map.setPaintProperty("cells-glow", "circle-color", color);
      map.setPaintProperty("cells-glow", "circle-opacity", opacity * 0.35);
      map.setPaintProperty("cells-glow", "circle-radius", dotRadiusExpression(data.bins, 2));
    }
  }, [mapReady, activeLayer, data, theme, opacity]);

  // Interaktivitas hover & klik sel
  useEffect(() => {
    if (!mapReady) return;
    const map = mapRef.current;
    const popup = popupRef.current;
    if (!map || !popup) return;

    function onMouseMove(e: MapLayerMouseEvent) {
      if (!map || !popup) return;
      const feat = e.features?.[0];
      if (!feat || !feat.properties) {
        popup.remove();
        map.getCanvas().style.cursor = "";
        map.setFilter("cells-hover", ["==", ["get", "lat"], -999]);
        return;
      }
      map.getCanvas().style.cursor = "pointer";
      const { lat, lon, v } = feat.properties as { lat: number; lon: number; v: number };
      map.setFilter("cells-hover", ["all", ["==", ["get", "lat"], lat], ["==", ["get", "lon"], lon]]);
      const label = layerDef.format === "hours" ? `${formatHours(v)} jam` : `${formatValue(activeLayer, v)} ${layerDef.unit}`;
      popup.setLngLat([lon, lat]).setHTML(`<strong>${label}</strong><br/><span>${formatLatLon(lat, lon)}</span>`).addTo(map);
    }

    function onMouseLeave() {
      if (!map || !popup) return;
      popup.remove();
      map.getCanvas().style.cursor = "";
      map.setFilter("cells-hover", ["==", ["get", "lat"], -999]);
    }

    function onClick(e: MapLayerMouseEvent) {
      const feat = e.features?.[0];
      if (!feat || !feat.properties) return;
      const { lat, lon } = feat.properties as { lat: number; lon: number };
      selectCell({ lat, lon });
    }

    map.on("mousemove", "cells-fill", onMouseMove);
    map.on("mouseleave", "cells-fill", onMouseLeave);
    map.on("click", "cells-fill", onClick);

    return () => {
      map.off("mousemove", "cells-fill", onMouseMove);
      map.off("mouseleave", "cells-fill", onMouseLeave);
      map.off("click", "cells-fill", onClick);
    };
  }, [mapReady, activeLayer, layerDef, selectCell]);

  // Sorot sel terpilih
  useEffect(() => {
    if (!mapReady) return;
    const map = mapRef.current;
    if (!map || !map.getLayer("cells-selected")) return;
    if (selected) {
      map.setFilter("cells-selected", ["all", ["==", ["get", "lat"], selected.lat], ["==", ["get", "lon"], selected.lon]]);
    } else {
      map.setFilter("cells-selected", ["==", ["get", "lat"], -999]);
    }
  }, [mapReady, selected]);

  // Load detail sel yang dipilih
  const detailKey = selected && resultId ? `${resultId}:${selected.lat}:${selected.lon}` : null;
  useEffect(() => {
    if (!detailKey || !selected || !resultId) return;
    let cancelled = false;

    fetch(`/api/map/cells/${resultId}?lat=${selected.lat}&lon=${selected.lon}`)
      .then(async (r) => {
        const body = await r.json();
        if (r.status === 404) return null;
        if (!r.ok || !body.ok) throw new Error(body?.error?.message);
        return body.data as CellDetail;
      })
      .then((d) => !cancelled && setDetailFetch({ key: detailKey, detail: d, error: false }))
      .catch(() => !cancelled && setDetailFetch({ key: detailKey, detail: null, error: true }));

    return () => {
      cancelled = true;
    };
  }, [detailKey, selected, resultId]);

  const detail = detailFetch?.key === detailKey ? detailFetch.detail : null;
  const detailState = !selected
    ? "idle"
    : !detailFetch || detailFetch.key !== detailKey
      ? "loading"
      : detailFetch.error
        ? "error"
        : "idle";

  // Overlay satelit VIIRS
  const viirsOverlay = useViirsOverlay({
    mapRef,
    popupRef,
    mapReady,
    theme,
    selection: viirs,
  });
  const changeViirs = useCallback(
    (next: DensityKey | null) => {
      setViirs(next);
      syncViirsToUrl(next);
    },
    [],
  );

  // Overlay oseanografi
  const oceanOverlay = useOceanOverlay({
    mapRef,
    popupRef,
    mapReady,
    theme,
    selection: ocean,
    filter,
    opacity: oceanOpacity,
  });
  const changeOcean = useCallback(
    (next: OceanVarKey | null) => {
      setOcean(next);
      syncOceanToUrl(next);
    },
    [],
  );

  // Overlay layer kustom
  const customLayersOverlay = useCustomLayersOverlay({
    mapRef,
    popupRef,
    mapReady,
    theme,
  });

  function flyToCell(cell: { lat: number; lon: number }) {
    selectCell(cell);
    mapRef.current?.flyTo({ center: [cell.lon, cell.lat], zoom: Math.max(mapRef.current.getZoom(), 7) });
    if (isMobile) setPanelOpen(false);
  }

  function changeLayer(key: MapLayerKey) {
    if (key === shownLayer) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set("layer", key);
    params.delete("cell");
    setSelected(null);
    setRequestedLayer(key);
    startLayerTransition(() => router.replace(`${pathname}?${params.toString()}`, { scroll: false }));
  }

  const topCells: TopCellRow[] = useMemo(() => {
    if (!data) return [];
    const rows: TopCellRow[] = [];
    for (let i = 0; i < Math.min(data.cells.length, 50 * 3); i += 3) {
      rows.push({ rank: i / 3 + 1, lat: data.cells[i], lon: data.cells[i + 1], value: data.cells[i + 2] });
    }
    return rows;
  }, [data]);

  return (
    <div ref={rootRef} className="relative flex h-[calc(100dvh-var(--topbar-height))] min-h-(--map-min-height) w-full overflow-hidden">
      {/* Panel layer & filter samping kiri */}
      {panelVisible ? (
        isMobile ? (
          <div role="dialog" aria-modal="true" aria-label="Pengaturan peta" className="fixed inset-0 z-50 flex flex-col bg-surface">
            <div className="flex h-16 items-center justify-between border-b border-border px-4">
              <Heading as="p" size="section">
                Layer &amp; filter
              </Heading>
              <IconButton label="Tutup pengaturan peta" icon={<X className="size-5" aria-hidden />} onClick={() => setPanelOpen(false)} />
            </div>
            <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto">
              <MapPanel
                theme={theme}
                shownLayer={shownLayer}
                onChangeLayer={changeLayer}
                layers={layers}
                viirs={viirs}
                onChangeViirs={changeViirs}
                viirsOverlay={viirsOverlay}
                ocean={ocean}
                onChangeOcean={changeOcean}
                oceanOverlay={oceanOverlay}
                oceanOpacity={oceanOpacity}
                onOceanOpacityChange={setOceanOpacity}
                customLayersOverlay={customLayersOverlay}
                opacity={opacity}
                onOpacityChange={setOpacity}
                data={data}
                topCell={topCells[0] ?? null}
                onOpenTopLocations={() => setTopLocationsOpen(true)}
                region={region}
              />
            </div>
          </div>
        ) : (
          <aside aria-label="Pengaturan peta" className="no-scrollbar glass-strong z-20 w-(--map-panel-width) shrink-0 overflow-y-auto border-r">
            <MapPanel
              theme={theme}
              shownLayer={shownLayer}
              onChangeLayer={changeLayer}
              layers={layers}
              viirs={viirs}
              onChangeViirs={changeViirs}
              viirsOverlay={viirsOverlay}
              ocean={ocean}
              onChangeOcean={changeOcean}
              oceanOverlay={oceanOverlay}
              oceanOpacity={oceanOpacity}
              onOceanOpacityChange={setOceanOpacity}
              customLayersOverlay={customLayersOverlay}
              opacity={opacity}
              onOpacityChange={setOpacity}
              data={data}
              topCell={topCells[0] ?? null}
              onOpenTopLocations={() => setTopLocationsOpen(true)}
              region={region}
            />
          </aside>
        )
      ) : null}

      <div className="relative min-w-0 flex-1">
        {/* Kanvas MapLibre */}
        <div className="absolute inset-0">
          <div ref={mapNode} className="h-full w-full" aria-label={`Peta ${layerDef.metricLabel}, ${region.name}`} role="region" />
        </div>

        {/* Toolbar mengambang atas */}
        <MapToolbar
          panelVisible={panelVisible}
          onTogglePanel={() => setPanelOpen((v) => !v)}
          onResetBounds={() => mapRef.current?.fitBounds(region.bbox, { padding: 24 })}
          theme={theme}
          onToggleTheme={toggleTheme}
          activeLayer={activeLayer}
          filter={{ from: filter.from, to: filter.to }}
          viirs={viirs}
          ocean={ocean}
          oceanOverlay={oceanOverlay}
          customLayersCount={customLayersOverlay.selectedLayerIds.size}
          statusSlot={statusSlot}
          mapError={mapError}
          regionError={regionError}
          layerStatus={layerStatus}
          data={data}
          dataError={dataError}
        />

        {/* State loading */}
        {layerStatus.status === "pending" && !data ? (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
            <StateView state="loading" title={`Memuat data ${layerDef.label.toLowerCase()}…`} className="glass-strong pointer-events-auto border-solid" />
          </div>
        ) : null}

        {/* Legenda kuantil */}
        {data ? <MapLegend layer={activeLayer} data={data} theme={theme} defaultOpen={false} /> : null}

        {/* Drawer detail inspeksi sel */}
        <CellDetailDrawer
          selected={selected}
          onClose={() => selectCell(null)}
          layer={activeLayer}
          filter={{ regionId: filter.regionId, from: filter.from, to: filter.to }}
          detail={detail}
          state={detailState}
          resultId={resultId}
          canCreateFinding={canCreateFinding}
        />

        {/* Dialog 50 lokasi teramai */}
        <TopLocationsDialog
          open={topLocationsOpen}
          onClose={() => setTopLocationsOpen(false)}
          layer={activeLayer}
          rows={topCells}
          onSelectCell={flyToCell}
        />
      </div>
    </div>
  );
}
