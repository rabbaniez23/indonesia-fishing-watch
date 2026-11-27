/**
 * Resolusi toponimi perairan maritim & Wilayah Pengelolaan Perikanan (WPP-RI)
 * berdasarkan koordinat latitude & longitude di wilayah perairan Indonesia.
 * Mengacu pada Permen KP No. 18/2014 & nama-nama perairan resmi Bakamla / Pushidrosal.
 */

export type MarineAreaInfo = {
  /** Nama daerah / perairan (mis. "Laut Natuna Utara", "Laut Jawa", "Selat Malaka"). */
  name: string;
  /** Kode WPP-RI (mis. "WPP 711"). */
  wpp: string;
  /** Label gabungan lengkap untuk tampilan (mis. "Laut Natuna Utara · WPP 711"). */
  label: string;
};

export function resolveMarineArea(lat: number, lon: number): MarineAreaInfo {
  // 1. Selat Malaka & Laut Andaman (WPP 571)
  if (lat >= 0 && lat <= 6.5 && lon >= 97.5 && lon <= 104.5) {
    if (lat >= 4.5 && lon < 98.8) {
      return { name: "Laut Andaman", wpp: "WPP 571", label: "Laut Andaman (WPP 571)" };
    }
    if (lat >= 2.5) {
      return { name: "Selat Malaka Bagian Utara", wpp: "WPP 571", label: "Selat Malaka Utara (WPP 571)" };
    }
    return { name: "Selat Malaka Bagian Selatan", wpp: "WPP 571", label: "Selat Malaka Selatan (WPP 571)" };
  }

  // 2. Samudra Hindia Barat Sumatra (WPP 572)
  if (lon < 105.5 && (lon < 98.0 || (lat <= 0 && lon < 102.5) || (lat <= -3 && lon < 104.5))) {
    if (lat >= 2.0) {
      return { name: "Samudra Hindia Barat Aceh", wpp: "WPP 572", label: "Samudra Hindia Barat Aceh (WPP 572)" };
    }
    if (lat >= -0.5 && lat < 2.0) {
      return { name: "Perairan Kepulauan Nias", wpp: "WPP 572", label: "Perairan Kep. Nias (WPP 572)" };
    }
    if (lat >= -3.5 && lat < -0.5) {
      return { name: "Perairan Kepulauan Mentawai", wpp: "WPP 572", label: "Perairan Kep. Mentawai (WPP 572)" };
    }
    return { name: "Perairan Barat Lampung & Enggano", wpp: "WPP 572", label: "Barat Lampung & Enggano (WPP 572)" };
  }

  // 3. Selat Karimata, Laut Natuna, & Laut Natuna Utara (WPP 711)
  if (lon >= 104.0 && lon <= 110.5 && lat >= -3.5 && lat <= 7.0) {
    if (lat >= 3.5) {
      return { name: "Laut Natuna Utara", wpp: "WPP 711", label: "Laut Natuna Utara (WPP 711)" };
    }
    if (lat >= 1.5 && lat < 3.5 && lon <= 106.5) {
      return { name: "Perairan Kepulauan Anambas", wpp: "WPP 711", label: "Kepulauan Anambas (WPP 711)" };
    }
    if (lat >= 1.5 && lat < 3.5) {
      return { name: "Perairan Kepulauan Natuna", wpp: "WPP 711", label: "Kepulauan Natuna (WPP 711)" };
    }
    if (lat >= 0.0 && lat < 1.5) {
      return { name: "Laut Natuna", wpp: "WPP 711", label: "Laut Natuna (WPP 711)" };
    }
    if (lat < 0.0 && lon >= 107.0) {
      return { name: "Selat Karimata", wpp: "WPP 711", label: "Selat Karimata (WPP 711)" };
    }
    return { name: "Perairan Bangka Belitung", wpp: "WPP 711", label: "Bangka Belitung (WPP 711)" };
  }

  // 4. Laut Jawa (WPP 712)
  if (lat >= -8.0 && lat < -3.0 && lon >= 105.8 && lon <= 116.5) {
    if (lon < 108.5) {
      return { name: "Laut Jawa Bagian Barat", wpp: "WPP 712", label: "Laut Jawa Barat (WPP 712)" };
    }
    if (lon >= 108.5 && lon <= 111.5) {
      return { name: "Laut Jawa Bagian Tengah", wpp: "WPP 712", label: "Laut Jawa Tengah (WPP 712)" };
    }
    if (lat <= -7.0 && lon >= 112.5 && lon <= 114.5) {
      return { name: "Selat Madura", wpp: "WPP 712", label: "Selat Madura (WPP 712)" };
    }
    if (lat >= -4.5 && lon >= 113.0) {
      return { name: "Laut Jawa Bagian Utara (Kalsel)", wpp: "WPP 712", label: "Laut Jawa Utara (WPP 712)" };
    }
    return { name: "Laut Jawa Bagian Timur", wpp: "WPP 712", label: "Laut Jawa Timur (WPP 712)" };
  }

  // 5. Samudra Hindia Selatan Jawa & Nusa Tenggara (WPP 573)
  if (lat < -6.0 && lon < 127.0 && (lat < -7.0 || lon < 106.5)) {
    if (lat >= -6.5 && lon >= 105.0 && lon <= 106.3) {
      return { name: "Selat Sunda", wpp: "WPP 572", label: "Selat Sunda (WPP 572)" };
    }
    if (lat < -7.5 && lon < 109.0) {
      return { name: "Samudra Hindia Selatan Jabar", wpp: "WPP 573", label: "Samudra Hindia Selatan Jabar (WPP 573)" };
    }
    if (lat < -7.8 && lon >= 109.0 && lon < 111.5) {
      return { name: "Samudra Hindia Selatan Jateng & DIY", wpp: "WPP 573", label: "Samudra Hindia Selatan Jateng (WPP 573)" };
    }
    if (lat < -8.0 && lon >= 111.5 && lon < 114.5) {
      return { name: "Samudra Hindia Selatan Jawa Timur", wpp: "WPP 573", label: "Samudra Hindia Selatan Jatim (WPP 573)" };
    }
    if (lat < -8.5 && lon >= 114.5 && lon < 117.0) {
      return { name: "Samudra Hindia Selatan Bali & Lombok", wpp: "WPP 573", label: "Samudra Hindia Selatan Bali-Lombok (WPP 573)" };
    }
    if (lat < -9.0 && lon >= 117.0 && lon < 120.0) {
      return { name: "Samudra Hindia Selatan Sumbawa & Sumba", wpp: "WPP 573", label: "Selatan Sumbawa-Sumba (WPP 573)" };
    }
    if (lat >= -10.5 && lat <= -8.5 && lon >= 119.0 && lon <= 124.5) {
      return { name: "Laut Sawu (NTT)", wpp: "WPP 573", label: "Laut Sawu (WPP 573)" };
    }
    if (lat < -10.0 && lon >= 122.0 && lon <= 127.0) {
      return { name: "Laut Timor Bagian Barat", wpp: "WPP 573", label: "Laut Timor Barat (WPP 573)" };
    }
  }

  // 6. Selat Makassar, Teluk Bone, Laut Bali & Laut Flores (WPP 713)
  if (lat >= -8.5 && lat <= -7.2 && lon >= 114.5 && lon <= 116.0) {
    return { name: "Laut Bali", wpp: "WPP 713", label: "Laut Bali (WPP 713)" };
  }
  if (lat >= -8.5 && lat <= -6.0 && lon > 116.0 && lon <= 123.0) {
    return { name: "Laut Flores", wpp: "WPP 713", label: "Laut Flores (WPP 713)" };
  }
  if (lat >= -5.5 && lat <= -3.0 && lon >= 120.0 && lon <= 121.5) {
    return { name: "Teluk Bone", wpp: "WPP 713", label: "Teluk Bone (WPP 713)" };
  }
  if (lon >= 116.5 && lon <= 120.0 && lat >= -5.5 && lat <= 2.5) {
    if (lat >= 0.5) {
      return { name: "Selat Makassar Bagian Utara", wpp: "WPP 713", label: "Selat Makassar Utara (WPP 713)" };
    }
    if (lat < 0.5 && lat >= -2.5) {
      return { name: "Selat Makassar Bagian Tengah", wpp: "WPP 713", label: "Selat Makassar Tengah (WPP 713)" };
    }
    return { name: "Selat Makassar Bagian Selatan", wpp: "WPP 713", label: "Selat Makassar Selatan (WPP 713)" };
  }

  // 7. Laut Sulawesi & Morotai (WPP 716)
  if (lat >= 1.0 && lat <= 5.5 && lon >= 117.5 && lon <= 130.0) {
    if (lon <= 122.0) {
      return { name: "Laut Sulawesi (Kaltara)", wpp: "WPP 716", label: "Laut Sulawesi Kaltara (WPP 716)" };
    }
    if (lon > 122.0 && lon <= 126.5) {
      return { name: "Laut Sulawesi (Sangihe-Talaud)", wpp: "WPP 716", label: "Laut Sulawesi Sangihe (WPP 716)" };
    }
    return { name: "Perairan Utara Halmahera & Morotai", wpp: "WPP 716", label: "Utara Halmahera-Morotai (WPP 716)" };
  }

  // 8. Teluk Tomini, Laut Maluku, Halmahera, Seram (WPP 715)
  if (lat >= -1.0 && lat <= 1.0 && lon >= 120.0 && lon <= 123.8) {
    return { name: "Teluk Tomini", wpp: "WPP 715", label: "Teluk Tomini (WPP 715)" };
  }
  if (lat >= -1.8 && lat <= 2.0 && lon > 123.8 && lon <= 127.5) {
    return { name: "Laut Maluku", wpp: "WPP 715", label: "Laut Maluku (WPP 715)" };
  }
  if (lat >= -1.5 && lat <= 1.8 && lon > 127.5 && lon <= 131.0) {
    return { name: "Laut Halmahera", wpp: "WPP 715", label: "Laut Halmahera (WPP 715)" };
  }
  if (lat >= -3.8 && lat < -1.5 && lon >= 127.0 && lon <= 131.5) {
    return { name: "Laut Seram", wpp: "WPP 715", label: "Laut Seram (WPP 715)" };
  }
  if (lat >= -3.5 && lat <= -1.8 && lon > 131.5 && lon <= 134.5) {
    return { name: "Teluk Berau & Bintuni", wpp: "WPP 715", label: "Teluk Berau-Bintuni (WPP 715)" };
  }

  // 9. Teluk Tolo & Laut Banda (WPP 714)
  if (lat >= -3.5 && lat <= -1.5 && lon >= 121.5 && lon <= 124.0) {
    return { name: "Teluk Tolo", wpp: "WPP 714", label: "Teluk Tolo (WPP 714)" };
  }
  if (lat >= -8.5 && lat <= -3.5 && lon >= 124.0 && lon <= 132.5) {
    if (lat >= -5.0) {
      return { name: "Laut Banda Bagian Utara", wpp: "WPP 714", label: "Laut Banda Utara (WPP 714)" };
    }
    if (lat < -5.0 && lat >= -6.8) {
      return { name: "Laut Banda (Kep. Banda)", wpp: "WPP 714", label: "Laut Banda (WPP 714)" };
    }
    return { name: "Laut Banda Bagian Selatan", wpp: "WPP 714", label: "Laut Banda Selatan (WPP 714)" };
  }

  // 10. Teluk Cenderawasih & Samudra Pasifik (WPP 717)
  if (lat >= -4.0 && lat <= -1.0 && lon >= 134.0 && lon <= 137.5) {
    return { name: "Teluk Cenderawasih", wpp: "WPP 717", label: "Teluk Cenderawasih (WPP 717)" };
  }
  if (lat >= 0.0 && lon >= 130.0 && lon <= 136.0) {
    return { name: "Samudra Pasifik Utara Papua Barat", wpp: "WPP 717", label: "Samudra Pasifik Papua Barat (WPP 717)" };
  }
  if (lat >= -3.0 && lon > 136.0 && lon <= 141.5) {
    return { name: "Samudra Pasifik Utara Jayapura", wpp: "WPP 717", label: "Samudra Pasifik Utara Papua (WPP 717)" };
  }

  // 11. Laut Aru, Laut Arafura, & Laut Timor Bagian Timur (WPP 718)
  if (lat >= -7.2 && lat <= -4.5 && lon >= 132.5 && lon <= 136.0) {
    return { name: "Laut Aru", wpp: "WPP 718", label: "Laut Aru (WPP 718)" };
  }
  if (lat < -7.0 && lon >= 132.5 && lon <= 137.0) {
    return { name: "Laut Arafura Bagian Barat", wpp: "WPP 718", label: "Laut Arafura Barat (WPP 718)" };
  }
  if (lat < -5.5 && lon > 137.0 && lon <= 141.5) {
    return { name: "Laut Arafura Bagian Timur", wpp: "WPP 718", label: "Laut Arafura Timur (WPP 718)" };
  }
  if (lat < -9.0 && lon >= 127.0 && lon < 132.5) {
    return { name: "Laut Timor Bagian Timur", wpp: "WPP 718", label: "Laut Timor Timur (WPP 718)" };
  }

  // Default fallback perairan Indonesia
  return {
    name: "Perairan Indonesia",
    wpp: "ZEE Indonesia",
    label: "Perairan Indonesia",
  };
}
