import definePlugin from "@utils/types";

export default definePlugin({
    name: "MetadataPreview",
    description: "Shows attachment dimensions, EXIF, and codec details before upload.",
    authors: [{ name: "CrimCord", id: 0n }],
    start() {
        console.log("[CrimCord] MetadataPreview initialized");
    },
    stop() {
        console.log("[CrimCord] MetadataPreview stopped");
    }
});
