/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { EquicordDevs } from "@utils/constants";
import definePlugin, { StartAt } from "@utils/types";
import { Alerts } from "@webpack/common";

export default definePlugin({
    name: "CrimCordSplash",
    description: "Shows a popcat welcome popup when the client starts.",
    authors: [EquicordDevs.nobody],
    startAt: StartAt.WebpackReady,
    start() {
        setTimeout(() => Alerts.show({
            title: "Welcome to CrimCord",
            body: <img src="https://media.tenor.com/VqQyx_FNvQoAAAAi/popcat-pop.gif" alt="Popcat" width={200} />,
            confirmText: "Let's go"
        }), 3000);
    }
});
