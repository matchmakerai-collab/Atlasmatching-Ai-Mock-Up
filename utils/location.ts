/** Extracts the city part of a `"City, ST"` style location string. */
export const getCity = (location: string): string => location.split(',')[0].trim();

export const isSameCity = (a: string, b: string): boolean =>
  getCity(a).toLowerCase() === getCity(b).toLowerCase();
