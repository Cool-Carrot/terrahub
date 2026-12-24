import { joinRoom } from "https://esm.run/trystero";

export function createTerraNet({ roomId = "terrahub-lobby", onPeerState, onPeerEvent, onPeerLeave }) {
  const selfId = crypto.randomUUID();
  const bc = "BroadcastChannel" in window ? new BroadcastChannel(`terrahub:${roomId}`) : null;

  // WebRTC room for friends on other devices/networks
  const p2pRoom = joinRoom({ appId: "carrots-are-amazing.terrahub.v1" }, roomId);
  const [sendState, getState] = p2pRoom.makeAction("state");
  const [sendEvent, getEvent] = p2pRoom.makeAction("event");

  getState((payload, peerId) => {
    if (payload?.id && payload.id !== selfId) onPeerState?.({ ...payload, _peerId: peerId });
  });

  getEvent((payload, peerId) => {
    if (payload?.id && payload.id !== selfId) onPeerEvent?.({ ...payload, _peerId: peerId });
  });

  p2pRoom.onPeerLeave((peerId) => onPeerLeave?.(peerId));

  if (bc) {
    bc.onmessage = (e) => {
      const msg = e.data;
      if (!msg || msg.id === selfId) return;
      if (msg.kind === "state") onPeerState?.(msg.payload);
      if (msg.kind === "event") onPeerEvent?.(msg.payload);
    };
  }

  return {
    selfId,
    broadcastState(payload) {
      const packet = { ...payload, id: selfId, t: Date.now() };
      sendState(packet);
      bc?.postMessage({ kind: "state", payload: packet });
    },
    broadcastEvent(payload) {
      const packet = { ...payload, id: selfId, t: Date.now() };
      sendEvent(packet);
      bc?.postMessage({ kind: "event", payload: packet });
    },
    leave() {
      bc?.close();
      p2pRoom.leave();
    },
  };
}
