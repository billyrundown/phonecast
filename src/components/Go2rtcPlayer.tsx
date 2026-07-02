"use client";

import { useEffect, useRef } from "react";

const GO2RTC_WS = "ws://127.0.0.1:1984/api/ws?src=phone";

type Props = {
  className?: string;
  onPlaying?: () => void;
  onStopped?: () => void;
};

export function Go2rtcPlayer({ className, onPlaying, onStopped }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const onPlayingRef = useRef(onPlaying);
  const onStoppedRef = useRef(onStopped);

  useEffect(() => {
    onPlayingRef.current = onPlaying;
    onStoppedRef.current = onStopped;
  }, [onPlaying, onStopped]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let cancelled = false;
    let ws: WebSocket | null = null;
    let pc: RTCPeerConnection | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    const cleanup = () => {
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      ws?.close();
      ws = null;
      if (pc) {
        pc.getSenders().forEach((sender) => sender.track?.stop());
        pc.close();
        pc = null;
      }
      video.srcObject = null;
    };

    const play = () => {
      video.play().catch(() => {
        if (!video.muted) {
          video.muted = true;
          void video.play();
        }
      });
    };

    const connect = () => {
      if (cancelled) return;

      cleanup();
      ws = new WebSocket(GO2RTC_WS);

      ws.addEventListener("open", async () => {
        if (cancelled || !ws) return;

        pc = new RTCPeerConnection({
          bundlePolicy: "max-bundle",
          iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
        });

        pc.addTransceiver("video", { direction: "recvonly" });

        pc.ontrack = (event) => {
          if (video.srcObject !== event.streams[0]) {
            video.srcObject = event.streams[0];
            play();
          }
        };

        video.onplaying = () => onPlayingRef.current?.();
        video.onemptied = () => onStoppedRef.current?.();
        video.onpause = () => {
          if (!video.srcObject) onStoppedRef.current?.();
        };

        pc.onicecandidate = (event) => {
          if (!ws || ws.readyState !== WebSocket.OPEN) return;
          ws.send(
            JSON.stringify({
              type: "webrtc/candidate",
              value: event.candidate?.candidate ?? "",
            }),
          );
        };

        pc.onconnectionstatechange = () => {
          if (!pc) return;
          if (pc.connectionState === "failed" || pc.connectionState === "disconnected") {
            cleanup();
            if (!cancelled) {
              reconnectTimer = setTimeout(connect, 3000);
            }
          }
        };

        ws.onmessage = async (event) => {
          if (!pc) return;
          const message = JSON.parse(event.data as string) as {
            type: string;
            value: string;
          };

          if (message.type === "webrtc/answer") {
            await pc.setRemoteDescription({ type: "answer", sdp: message.value });
          } else if (message.type === "webrtc/candidate" && message.value) {
            await pc
              .addIceCandidate({ candidate: message.value, sdpMid: "0" })
              .catch(() => undefined);
          }
        };

        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        ws.send(JSON.stringify({ type: "webrtc/offer", value: offer.sdp }));
      });

      ws.addEventListener("close", () => {
        if (!cancelled) {
          reconnectTimer = setTimeout(connect, 3000);
        }
      });
    };

    connect();

    return () => {
      cancelled = true;
      cleanup();
    };
  }, []);

  return (
    <video
      ref={videoRef}
      className={className}
      autoPlay
      playsInline
      muted
      controls
    />
  );
}
