import definePlugin from "@utils/types";

export default definePlugin({
    name: "ThreadDiffBookmarks",
    description: "Saves a local last-read anchor per thread or forum post with quick jump support.",
    authors: [{ name: "CrimCord", id: 0n }],
    start() {
        console.log("[CrimCord] ThreadDiffBookmarks initialized");
    },
    stop() {
        console.log("[CrimCord] ThreadDiffBookmarks stopped");
    }
});
