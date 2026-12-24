import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { UserStore } from "@webpack/common";

const OWNER_DISCORD_ID = "1099030510484856842";
const NON_OWNER_MAX_PLATFORMS = 2;

export const PLATFORM_TARGETS = [
    "playstation",
    "xbox",
    "vr",
    "desktop-windows",
    "desktop-macos",
    "desktop-linux",
    "mobile-android",
    "mobile-ios",
    "web"
] as const;

export type PlatformTarget = (typeof PLATFORM_TARGETS)[number];

export const settings = definePluginSettings({
    selectedPlatforms: {
        type: OptionType.STRING,
        description: "Comma-separated platforms to spoof (owner: unlimited, others: max 2).",
        default: "desktop-windows,mobile-android",
        restartNeeded: true
    },
    spoofUserAgent: {
        type: OptionType.BOOLEAN,
        description: "Patch navigator userAgent/platform hints for the primary spoofed target.",
        default: true
    },
    logAppliedState: {
        type: OptionType.BOOLEAN,
        description: "Log effective platform list and owner quota checks to console.",
        default: true
    }
});

function isOwner(): boolean {
    return UserStore?.getCurrentUser?.()?.id === OWNER_DISCORD_ID;
}

function parsePlatforms(raw: string): PlatformTarget[] {
    const validSet = new Set<string>(PLATFORM_TARGETS);
    const seen = new Set<PlatformTarget>();

    for (const part of raw.split(",")) {
        const key = part.trim().toLowerCase();
        if (validSet.has(key)) {
            seen.add(key as PlatformTarget);
        }
    }

    return Array.from(seen);
}

export function getEffectivePlatforms(rawInput?: string): {
    platforms: PlatformTarget[];
    isOwner: boolean;
    wasClamped: boolean;
} {
    const owner = isOwner();
    const parsed = parsePlatforms(rawInput ?? settings.store.selectedPlatforms ?? "");
    const fallback: PlatformTarget[] = parsed.length > 0 ? parsed : ["desktop-windows"];

    if (owner) {
        return { platforms: fallback, isOwner: true, wasClamped: false };
    }

    const clamped = fallback.slice(0, NON_OWNER_MAX_PLATFORMS);
    return {
        platforms: clamped,
        isOwner: false,
        wasClamped: fallback.length > NON_OWNER_MAX_PLATFORMS
    };
}

function mapPlatformToIdentifyProps(target: PlatformTarget) {
    switch (target) {
        case "playstation":
            return { os: "PlayStation", browser: "Discord Embedded" };
        case "xbox":
            return { os: "Xbox", browser: "Discord Embedded" };
        case "vr":
            return { os: "Quest", browser: "Discord VR" };
        case "desktop-windows":
            return { os: "Windows", browser: "Discord Client" };
        case "desktop-macos":
            return { os: "Mac OS X", browser: "Discord Client" };
        case "desktop-linux":
            return { os: "Linux", browser: "Discord Client" };
        case "mobile-android":
            return { os: "Android", browser: "Discord Android" };
        case "mobile-ios":
            return { os: "iOS", browser: "Discord iOS" };
        case "web":
        default:
            return { os: "Windows", browser: "Chrome" };
    }
}

export default definePlugin({
    name: "PlatformSpoofer",
    description: "Spoof client platform targets (owner: all, non-owners: max 2).",
    authors: [{ name: "CrimCord", id: 1099030510484856842n }],
    settings,

    patches: [{
        find: "_doIdentify(){",
        replacement: {
            match: /(\[IDENTIFY\].*let.{0,5}=\{.*properties:)(.*),presence/,
            replace: "$1{...$2,...$self.getProps()},presence"
        }
    }],

    getProps() {
        const primary = parsePlatforms(settings.store.selectedPlatforms ?? "")[0] ?? "desktop-windows";
        if (settings.store.logAppliedState) console.log("[CrimCord:platformSpoofer]", primary);
        return mapPlatformToIdentifyProps(primary);
    }
});
