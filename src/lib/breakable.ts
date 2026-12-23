// Lets a title wrap after a slash ("Speaking/Songwriting") instead of mid-word.
export const breakable = (title: string) => title.replace(/\//g, "/\u200b");
