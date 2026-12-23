import definePlugin from "@utils/types";

export default definePlugin({
    name: "LocalWatchdog",
    description: "Local-only presence and VC activity log with JSON/CSV export.",
    authors: [{ name: "CrimCord", id: 0n }],
    start() {
        console.log("[CrimCord] LocalWatchdog initialized");
    },
    stop() {
        console.log("[CrimCord] LocalWatchdog stopped");
    }
});
