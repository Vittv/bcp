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

fn build_activity(payload: &PresencePayload) -> Activity<'_> {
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

    let button = match (&payload.button_label, &payload.button_url) {
        (Some(label), Some(url)) if !label.is_empty() && !url.is_empty() => Some((label, url)),
        _ => None,
    };
    if let Some((label, url)) = button {
        activity = activity.buttons(vec![Button::new(label, url)]);
    }

    activity
}

fn take_client(state: &tauri::State<'_, DiscordState>) -> Result<Option<DiscordIpcClient>, String> {
    let mut slot = state
        .client
        .try_lock()
        .map_err(|_| "discord busy".to_string())?;
    Ok(slot.take())
}

fn put_client(state: &tauri::State<'_, DiscordState>, client: DiscordIpcClient) {
    if let Ok(mut slot) = state.client.try_lock() {
        if slot.is_none() {
            *slot = Some(client);
            return;
        }
    }
    // if we can't return it, close it to avoid leaking the socket
    let mut client = client;
    let _ = client.close();
}

#[tauri::command]
pub fn discord_set_presence(
    state: tauri::State<'_, DiscordState>,
    payload: PresencePayload,
) -> Result<(), String> {
    let mut client = match take_client(&state)? {
        Some(client) => client,
        None => {
            let mut client = DiscordIpcClient::new(APP_ID);
            client.connect().map_err(|e| e.to_string())?;
            client
        }
    };

    let activity = build_activity(&payload);
    let result = client.set_activity(activity).map_err(|e| e.to_string());
    match result {
        Ok(()) => {
            put_client(&state, client);
            Ok(())
        }
        Err(err) => {
            let _ = client.close();
            Err(err)
        }
    }
}

#[tauri::command]
pub fn discord_clear_presence(state: tauri::State<'_, DiscordState>) -> Result<(), String> {
    let mut client = match take_client(&state)? {
        Some(client) => client,
        None => return Ok(()),
    };
    let result = client.clear_activity().map_err(|e| e.to_string());
    match result {
        Ok(()) => {
            put_client(&state, client);
            Ok(())
        }
        Err(err) => {
            let _ = client.close();
            Err(err)
        }
    }
}

#[tauri::command]
pub fn discord_disconnect(state: tauri::State<'_, DiscordState>) -> Result<(), String> {
    let mut slot = state
        .client
        .try_lock()
        .map_err(|_| "discord busy".to_string())?;
    if let Some(mut client) = slot.take() {
        let _ = client.close();
    }
    Ok(())
}
