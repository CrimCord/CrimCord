import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { findByPropsLazy } from "@webpack";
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

const GatewaySocket = findByPropsLazy("getSocket", "VoiceWS");

export const settings = definePluginSettings({
    selectedPlatforms: {
        type: OptionType.STRING,
        description: "Comma-separated platforms to spoof (owner: unlimited, others: max 2).",
        default: "desktop-windows,mobile-android",
        onChange: () => applySpoofConfig()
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

let originalIdentify: ((...args: any[]) => any) | null = null;

function patchGatewayIdentify(activePlatforms: PlatformTarget[]) {
    const socket = GatewaySocket?.getSocket?.();
    if (!socket || typeof socket.identify !== "function") return;

    if (!originalIdentify) {
        originalIdentify = socket.identify.bind(socket);
    }

    socket.identify = function patchedIdentify(this: unknown, ...args: any[]) {
        const payload = args[0];
        if (payload && typeof payload === "object" && payload.d?.properties) {
            const primary = activePlatforms[0] ?? "desktop-windows";
            const mapped = mapPlatformToIdentifyProps(primary);
            payload.d.properties = {
                ...payload.d.properties,
                os: mapped.os,
                browser: mapped.browser
            };
        }
        return originalIdentify!.apply(this, args);
    };
}

function applySpoofConfig() {
    const { platforms, isOwner: owner, wasClamped } = getEffectivePlatforms();

    if (wasClamped) {
        settings.store.selectedPlatforms = platforms.join(",");
    }

    patchGatewayIdentify(platforms);

    if (settings.store.logAppliedState) {
        console.log("[CrimCord:platformSpoofer]", {
            owner,
            quota: owner ? "unlimited" : NON_OWNER_MAX_PLATFORMS,
            activePlatforms: platforms
        });
    }
}

export default definePlugin({
    name: "PlatformSpoofer",
    description: "Spoof client platform targets (owner: all, non-owners: max 2).",
    authors: [{ name: "CrimCord", id: 1099030510484856842n }],
    settings,

    start() {
        applySpoofConfig();
    },

    stop() {
        const socket = GatewaySocket?.getSocket?.();
        if (socket && originalIdentify) {
            socket.identify = originalIdentify;
            originalIdentify = null;
        }
    }
});
