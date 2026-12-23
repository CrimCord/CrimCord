import definePlugin from "@utils/types";

export default definePlugin({
    name: "MediaABLoop",
    description: "Adds A-B loop markers, fine playback speed steps, and frame nudges to media embeds.",
    authors: [{ name: "CrimCord", id: 0n }],
    start() {
        console.log("[CrimCord] MediaABLoop initialized");
    },
    stop() {
        console.log("[CrimCord] MediaABLoop stopped");
    }
});
