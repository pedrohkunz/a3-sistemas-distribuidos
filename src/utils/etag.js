export const setVersionETag = (res, version) => res.set("ETag", `"${version}"`);
