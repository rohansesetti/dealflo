/** Placeholder logos for the invented demo companies. Any other company shows its initials until it has a real logo. */
export type Mark = { bg: string; ink: string; fill?: string; line?: string };

const petal = (y: number) => `M22.6 ${y}C17 ${y} 13.4 ${y - 3.4} 13.4 ${y - 8.4}C19 ${y - 8.4} 22.6 ${y - 5} 22.6 ${y}ZM25.4 ${y}C31 ${y} 34.6 ${y - 3.4} 34.6 ${y - 8.4}C29 ${y - 8.4} 25.4 ${y - 5} 25.4 ${y}Z`;
const house = (x: number, top: number) => `M${x} 37V${top + 5}L${x + 4.5} ${top}L${x + 9} ${top + 5}V37ZM${x + 3} 30.5V37H${x + 6}V30.5Z`;

export const SAMPLE_LOGOS: Record<string, Mark> = {
  // A pen nib
  'Quillmark': { bg: '#4A2F6B', ink: '#FFFFFF', fill: 'M24 8L35 25L29 36H19L13 25ZM25 28.2A3.4 3.4 0 1 0 23 28.2V36H25ZM19 38H29V41H19Z' },
  // A blood drop with a cross
  'Marrowfield Health': { bg: '#FBE3E4', ink: '#B4232F', fill: 'M24 7C31 16 36 21.5 36 28A12 12 0 0 1 12 28C12 21.5 17 16 24 7ZM22 22V26H18V30H22V34H26V30H30V26H26V22Z' },
  // An ear of rye
  'Cobble & Rye': { bg: '#A4521C', ink: '#FFF1DC', fill: `M24 7C27 10 27 14 24 17C21 14 21 10 24 7Z${petal(25)}${petal(32)}${petal(39)}M23 24H25V42H23Z` },
  // A seedling over soil
  'Loamworks': { bg: '#2F5D3A', ink: '#E9F3D8', fill: 'M22.6 32V23C15.5 23 11 18.5 11 11.5C18 11.5 22.4 15.3 23.8 20.5C25.2 16.8 29.5 14 37 14C37 21 32.5 25.5 25.4 25.5V32ZM10 34H38V37.5H10ZM15 40H33V42H15Z' },
  // Heat rising in waves
  'Tidewell Energy': { bg: '#0E5E68', ink: '#FFFFFF', line: 'M10 17C14.7 11.5 19.3 11.5 24 17S33.3 22.5 38 17M10 26C14.7 20.5 19.3 20.5 24 26S33.3 31.5 38 26M10 35C14.7 29.5 19.3 29.5 24 35S33.3 40.5 38 35' },
  // A bridge
  'Norwick Labs': { bg: '#DDE8F7', ink: '#1D4F91', fill: 'M8 15H40V35H37V29A5.5 5.5 0 0 0 26 29V35H22V29A5.5 5.5 0 0 0 11 29V35H8Z' },
  // Three houses in a row
  'Harbour Row': { bg: '#1F3F63', ink: '#F4E9D6', fill: `${house(9, 17)}${house(19.5, 11)}${house(30, 17)}` },
  // An acorn
  'Orchard & Oak Foods': { bg: '#F3E7C9', ink: '#5B4A12', fill: 'M22.6 7H25.4V11.2C32.5 11.7 37 15.5 37 21H11C11 15.5 15.5 11.7 22.6 11.2ZM13.5 23.5H34.5C34.5 32 30 37.5 24 41.5C18 37.5 13.5 32 13.5 23.5Z' },
  // A five-bar tally
  'Tallybrook': { bg: '#C7E3D4', ink: '#0F4F3C', line: 'M13.5 13V35M20.5 13V35M27.5 13V35M34.5 13V35M9 31L39 17' },
};
