// The engravings' files. A dish's record holds its picture (schema.org's image, a file list: corpus/images.json)
// with the file's address, `art/<name>.webp`; the build gives each address its bytes (`rb-art`): inline in a
// single file, the file itself beside the script in a bundle. With no build's map (the tests), the address as it is.
/** Where the page loads the file the record names: `art` is the build's map of address to source. */
export const fileOf = (art, url) => art?.[url] ?? url;
/** What a picture was drawn from, by its sources: a photograph, or the recipe's words alone. */
export const drawnFrom = srcs => srcs.some(s => s.kind === 'photo') ? 'from a photograph' : 'from the recipe’s words alone: there is no photograph';
