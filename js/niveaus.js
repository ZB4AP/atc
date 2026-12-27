/* Wat elk niveau aan en uit zet. Beginner en geoefend zijn bewust eenvoudig gehouden. */
export const NIVEAU = {
  beginner: { aankomst: 8, vertrek: 8, eenBaan: true, zelfKruisen: true, zog: false, wachten: false, tips: true, knoppen: true, typen: false, metar: false, leesfout: 0 },
  geoefend: { aankomst: 14, vertrek: 14, eenBaan: false, zelfKruisen: false, zog: false, wachten: false, tips: false, knoppen: true, typen: false, metar: false, leesfout: 0 },
  prof: { aankomst: 24, vertrek: 24, eenBaan: false, zelfKruisen: false, zog: true, wachten: true, tips: false, knoppen: true, typen: true, metar: true, leesfout: 0 },
  expert: { aankomst: 34, vertrek: 34, eenBaan: false, zelfKruisen: false, zog: true, wachten: true, tips: false, knoppen: false, typen: true, metar: true, leesfout: .1 }
};
