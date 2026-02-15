/**
 * Get favicon URL using Google's Favicon API
 * @param {string} website - The website URL
 * @param {number} size - Icon size (default: 64)
 * @returns {string|null} - Favicon URL or null if invalid
 */
export const getFaviconUrl = (website, size = 64) => {
  if (!website) return null;
  
  try {
    const domain = new URL(website).hostname;
    return `https://www.google.com/s2/favicons?domain=${domain}&sz=${size}`;
  } catch (error) {
    console.error('Invalid website URL:', website);
    return null;
  }
};
