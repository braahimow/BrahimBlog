export const getLessonVideoSource = (videoUrl) => {
  try {
    const url = new URL(videoUrl)
    const host = url.hostname.toLowerCase().replace(/^www\./, "")
    const pathSegments = url.pathname.split("/").filter(Boolean)

    if (host === "youtu.be") {
      const videoId = pathSegments[0] || ""
      if (/^[\w-]{11}$/.test(videoId)) {
        return { type: "embed", src: `https://www.youtube-nocookie.com/embed/${videoId}` }
      }
    } else if (["youtube.com", "m.youtube.com", "youtube-nocookie.com"].includes(host)) {
      const videoId = url.pathname === "/watch"
        ? url.searchParams.get("v") || ""
        : ["embed", "shorts", "live"].includes(pathSegments[0])
          ? pathSegments[1] || ""
          : ""
      if (/^[\w-]{11}$/.test(videoId)) {
        return { type: "embed", src: `https://www.youtube-nocookie.com/embed/${videoId}` }
      }
    } else if (host === "vimeo.com" || host === "player.vimeo.com") {
      const videoIndex = pathSegments.findIndex((segment) => /^\d+$/.test(segment))
      if (videoIndex !== -1) {
        const videoId = pathSegments[videoIndex]
        const embedUrl = new URL(`https://player.vimeo.com/video/${videoId}`)
        const privacyHash = url.searchParams.get("h")
          || pathSegments.slice(videoIndex + 1).find((segment) => /^[a-z0-9]+$/i.test(segment))
        if (privacyHash) embedUrl.searchParams.set("h", privacyHash)
        return { type: "embed", src: embedUrl.toString() }
      }
    }

    if (/\.(mp4|m4v|webm|ogv|ogg)$/i.test(url.pathname)) {
      return { type: "file", src: url.toString() }
    }
  } catch {
    return null
  }

  return null
}
