import definePlugin from "@utils/types";

export default definePlugin({
    name: "PayloadInspector",
    description: "On-demand inline decoder drawer for Base64, hex, and JWT payloads.",
    authors: [{ name: "CrimCord", id: 0n }],
    start() {
        console.log("[CrimCord] PayloadInspector initialized");
    },
    stop() {
        console.log("[CrimCord] PayloadInspector stopped");
    }
});
