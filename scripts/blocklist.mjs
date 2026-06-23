// Authors the SPARQL occupation queries dragged in who aren't academic figures
// (tagged physician/chemist/inventor/poet as a credential but famous as
// politicians, entrepreneurs, or entertainers). Excluded from every category.
export const BLOCKLIST = new Set([
  "Elon Musk",
  "Sergey Brin",
  "Walt Disney",
  "Margaret Thatcher",
  "Emmanuel Macron",
  "Ursula von der Leyen",
  "Michelle Bachelet",
  "Mahathir Mohamad",
  "Claudia Sheinbaum",
  "Freddie Mercury",
  "Tupac Shakur",
  "Hedy Lamarr",
  "J. K. Rowling",
]);
