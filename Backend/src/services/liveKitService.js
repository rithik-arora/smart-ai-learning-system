import { AccessToken } from "livekit-server-sdk";

export const generateLiveKitToken = async ({
  roomName,
  participantIdentity,
  participantName,
  isHost = false,
}) => {
  const apiKey = process.env.LIVEKIT_API_KEY || "devkey";
  const apiSecret = process.env.LIVEKIT_API_SECRET || "secret_default_key_for_local_dev_123456789";

  const at = new AccessToken(apiKey, apiSecret, {
    identity: String(participantIdentity),
    name: participantName || "Anonymous Participant",
    ttl: "4h",
  });

  at.addGrant({
    roomJoin: true,
    room: String(roomName),
    canPublish: true,
    canSubscribe: true,
    canPublishData: true,
    roomAdmin: isHost,
  });

  return await at.toJwt();
};

export const getLiveKitUrl = () => {
  return process.env.LIVEKIT_URL || "wss://demo.livekit.io";
};

