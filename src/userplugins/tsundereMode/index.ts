import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { chooseFile } from "@utils/web";
import { Constants, GuildMemberStore, RestAPI, SelectedGuildStore, showToast, UserStore } from "@webpack/common";

const NICKS = [
    "B-Baka!", "Not like I like you", "Hmph!", "Don't get the wrong idea",
    "It's not for you, idiot", "Tsun Tsun", "W-Whatever", "Stop staring, baka"
];

const settings = definePluginSettings({
    suffix: { type: OptionType.STRING, description: "Added to every message", default: "(uwu daddy)" },
    extra: { type: OptionType.STRING, description: "Sometimes added too", default: "please play misery uwu" },
    extraChance: { type: OptionType.SLIDER, description: "Chance of the extra line (%)", markers: [0, 10, 30, 50, 100], default: 30 },
    rotateNick: { type: OptionType.BOOLEAN, description: "Rotate your nickname in the server open when it starts (needs Change Nickname permission)", default: true },
    interval: { type: OptionType.NUMBER, description: "Seconds between nickname changes (minimum 5)", default: 60 }
});

let timer: ReturnType<typeof setTimeout> | undefined;
let run = 0;
let target: { guildId: string; nick: string | null; } | null = null;

const setNick = (guildId: string, nick: string | null) =>
    RestAPI.patch({ url: `/guilds/${guildId}/members/@me`, body: { nick } });

function rotate(id: number, index: number) {
    timer = setTimeout(async () => {
        let wait = 0;
        if (!target) {
            const guildId = SelectedGuildStore.getGuildId();
            if (guildId) target = { guildId, nick: GuildMemberStore.getMember(guildId, UserStore.getCurrentUser().id)?.nick ?? null };
        }
        if (target) {
            try {
                await setNick(target.guildId, NICKS[index++ % NICKS.length]);
            } catch (e: any) {
                if (e?.status !== 429) return showToast({ text: "Tsundere: nickname change refused, rotation stopped" });
                wait = (e.body?.retry_after ?? 60) * 1000;
            }
        }
        if (wait) await new Promise(r => setTimeout(r, wait));
        if (id === run) rotate(id, index);
    }, Math.max(5, settings.store.interval || 60) * 1000);
}

async function pickAvatar() {
    const file = await chooseFile("image/png,image/jpeg,image/gif");
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async () => {
        try {
            await RestAPI.patch({ url: Constants.Endpoints.ME, body: { avatar: reader.result } });
            showToast({ text: "Avatar changed. H-happy now?" });
        } catch {
            showToast({ text: "Discord refused the avatar change. Set it in User Settings instead." });
        }
    };
    reader.readAsDataURL(file);
}

export default definePlugin({
    name: "TsundereMode",
    description: "Tsundere nickname rotation, message suffixes and an avatar picker",
    authors: [{ name: "CrimCord", id: 0n }],
    settings,

    toolboxActions: {
        "Set tsundere avatar": pickAvatar
    },

    onBeforeMessageSend(_, msg) {
        if (!msg.content.trim() || msg.content.startsWith("/") || msg.content.endsWith("```")) return;

        let add = ` ${settings.store.suffix}`;
        if (Math.random() * 100 < settings.store.extraChance) add += ` ${settings.store.extra}`;
        if (msg.content.length + add.length <= 2000) msg.content += add;
    },

    start() {
        if (settings.store.rotateNick) rotate(++run, 0);
    },

    stop() {
        run++;
        clearTimeout(timer);
        if (target) setNick(target.guildId, target.nick).catch(() => showToast({ text: "Couldn't restore your nickname" }));
        target = null;
    }
});
