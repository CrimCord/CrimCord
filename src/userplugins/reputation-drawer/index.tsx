import definePlugin from "@utils/types";

export default definePlugin({
    name: "ReputationDrawer",
    description: "On-demand domain, invite, and file inspection drawer.",
    authors: [{ name: "CrimCord", id: 0n }],
    start() {
        console.log("[CrimCord] ReputationDrawer initialized");
    },
    stop() {
        console.log("[CrimCord] ReputationDrawer stopped");
    }
});
