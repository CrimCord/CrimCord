import definePlugin from "@utils/types";

export default definePlugin({
    name: "MultiAccountGuard",
    description: "Warns in the composer when posting in unfamiliar guilds or alt sessions.",
    authors: [{ name: "CrimCord", id: 0n }],
    start() {
        console.log("[CrimCord] MultiAccountGuard initialized");
    },
    stop() {
        console.log("[CrimCord] MultiAccountGuard stopped");
    }
});
