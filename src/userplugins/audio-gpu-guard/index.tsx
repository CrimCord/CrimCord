import definePlugin from "@utils/types";

export default definePlugin({
    name: "AudioGpuGuard",
    description: "Alerts when Windows audio routing or GPU preferences drift.",
    authors: [{ name: "CrimCord", id: 0n }],
    start() {
        console.log("[CrimCord] AudioGpuGuard initialized");
    },
    stop() {
        console.log("[CrimCord] AudioGpuGuard stopped");
    }
});
