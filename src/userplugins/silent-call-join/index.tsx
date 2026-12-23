import definePlugin from "@utils/types";

export default definePlugin({
    name: "SilentCallJoin",
    description: "Joins DM and group calls without ringing everyone by default.",
    authors: [{ name: "CrimCord", id: 0n }],
    start() {
        console.log("[CrimCord] SilentCallJoin initialized");
    },
    stop() {
        console.log("[CrimCord] SilentCallJoin stopped");
    }
});
