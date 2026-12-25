// discord rich presence for the desktop shell. off by default; the frontend
// decides when to connect, what to show, and when to clear. all failures are
// non-fatal because discord may not be running.
use std::sync::Mutex;

use discord_rich_presence::activity::{Activity, Assets, Button, StatusDisplayType, Timestamps};
use discord_rich_presence::{DiscordIpc, DiscordIpcClient};
use serde::Deserialize;

const APP_ID: &str = "1586080256073277605";

pub struct DiscordState {
    client: Mutex<Option<DiscordIpcClient>>,
}

impl DiscordState {
    pub fn new() -> Self {
        Self {
            client: Mutex::new(None),
        }
    }
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PresencePayload {
    pub details: String,
    pub state: Option<String>,
    pub large_image: Option<String>,
    pub large_text: Option<String>,
    pub start_timestamp: Option<i64>,
    pub button_label: Option<String>,
    pub button_url: Option<String>,
}

fn connect_locked(slot: &mut Option<DiscordIpcClient>) -> Result<(), String> {
    let mut client = DiscordIpcClient::new(APP_ID);
    client.connect().map_err(|e| e.to_string())?;
    *slot = Some(client);
    Ok(())
}

#[tauri::command]
pub fn discord_set_presence(
    state: tauri::State<'_, DiscordState>,
    payload: PresencePayload,
) -> Result<(), String> {
    let mut slot = state.client.lock().map_err(|_| "discord state poisoned".to_string())?;
    if slot.is_none() {
        if let Err(err) = connect_locked(&mut slot) {
            return Err(err);
        }
    }

    let mut activity = Activity::new()
        .details(&payload.details)
        .status_display_type(StatusDisplayType::Details);

    if let Some(ref s) = payload.state {
        if !s.is_empty() {
            activity = activity.state(s);
        }
    }

    let mut assets = Assets::new();
    let mut has_assets = false;
    if let Some(ref key) = payload.large_image {
        if !key.is_empty() {
            assets = assets.large_image(key);
            has_assets = true;
        }
    }
    if let Some(ref text) = payload.large_text {
        if !text.is_empty() {
            assets = assets.large_text(text);
            has_assets = true;
        }
    }
    if has_assets {
        activity = activity.assets(assets);
    }

    if let Some(ts) = payload.start_timestamp {
        activity = activity.timestamps(Timestamps::new().start(ts));
    }

    let button = match (payload.button_label, payload.button_url) {
        (Some(label), Some(url)) if !label.is_empty() && !url.is_empty() => Some((label, url)),
        _ => None,
    };
    if let Some((ref label, ref url)) = button {
        activity = activity.buttons(vec![Button::new(label, url)]);
    }

    let result = match slot.as_mut() {
        Some(client) => client.set_activity(activity).map_err(|e| e.to_string()),
        None => Err("discord client unavailable".to_string()),
    };

    if result.is_err() {
        // drop the dead connection so the next call reconnects
        if let Some(mut client) = slot.take() {
            let _ = client.close();
        }
    }

    result
}

#[tauri::command]
pub fn discord_clear_presence(state: tauri::State<'_, DiscordState>) -> Result<(), String> {
    let mut slot = state.client.lock().map_err(|_| "discord state poisoned".to_string())?;
    let Some(client) = slot.as_mut() else {
        return Ok(());
    };
    let result = client.clear_activity().map_err(|e| e.to_string());
    if result.is_err() {
        if let Some(mut client) = slot.take() {
            let _ = client.close();
        }
    }
    result
}

#[tauri::command]
pub fn discord_disconnect(state: tauri::State<'_, DiscordState>) -> Result<(), String> {
    let mut slot = state.client.lock().map_err(|_| "discord state poisoned".to_string())?;
    if let Some(mut client) = slot.take() {
        let _ = client.close();
    }
    Ok(())
}
