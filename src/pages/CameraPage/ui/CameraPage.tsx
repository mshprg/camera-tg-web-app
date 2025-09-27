import styles from "./CameraPage.module.scss";
import {useEffect, useRef} from "react";
import { useSearchParams } from "react-router";

function waitForIceGatheringComplete(pc: RTCPeerConnection): Promise<RTCSessionDescriptionInit> {
	return new Promise((resolve) => {
		if (pc.iceGatheringState === "complete") {
			resolve(pc.localDescription!);
		} else {
			pc.addEventListener("icegatheringstatechange", () => {
				if (pc.iceGatheringState === "complete") {
					resolve(pc.localDescription!);
				}
			});
		}
	});
}

export const CameraPage = () => {

	const [searchParams] = useSearchParams()

	const cameraName = searchParams.get("cameraName");
	const cameraId = searchParams.get("cameraId");

	console.log(cameraName, cameraId);

	const videoRef = useRef<HTMLVideoElement>(null);

	// MSE connection
	/*
	useEffect(() => {
		if (!videoRef.current) return;

		const video = videoRef.current;
		const mediaSource = new MediaSource();
		video.src = URL.createObjectURL(mediaSource);

		let sourceBuffer: SourceBuffer;
		let ws: WebSocket;

		mediaSource.addEventListener('sourceopen', () => {
			// Кодек возьми из документации сервера (обычно H.264 + AAC)
			sourceBuffer = mediaSource.addSourceBuffer('video/mp4; codecs="avc1.42E01E, mp4a.40.2"');

			// Подключаемся к серверу по WS
			ws = new WebSocket(`${import.meta.env.VITE_STREAM_URL}/stream/camera_1/channel/0/mse?uuid=camera_1&channel=0`);
			ws.binaryType = 'arraybuffer';

			let queue: ArrayBuffer[] = [];
			let updating = false;

			sourceBuffer.addEventListener('updateend', () => {
				updating = false;
				if (queue.length > 0 && !sourceBuffer.updating) {
					const segment = queue.shift()!;
					sourceBuffer.appendBuffer(segment);
					updating = true;
				}
			});

			ws.onmessage = (event) => {
				const segment = new Uint8Array(event.data);
				queue.push(segment.buffer);
				if (!sourceBuffer.updating && !updating) {
					const next = queue.shift()!;
					sourceBuffer.appendBuffer(next);
					updating = true;
				}
			};

			ws.onclose = () => {
				console.log('WebSocket закрыт');
			};
			ws.onerror = (e) => {
				console.error('WebSocket ошибка', e);
			};
		});

		return () => {
			ws?.close();
		};
	}, []);
	*/

	// WebRTC connection
	useEffect(() => {
		if (!videoRef.current) return;

		const pc = new RTCPeerConnection();

		pc.addTransceiver("video", { direction: "recvonly" });

		pc.ontrack = (event) => {
			if (videoRef.current) {
				videoRef.current.srcObject = event.streams[0];
			}
		}

		const startWebRTC = async () => {
			try {
				const offer = await pc.createOffer();
				await pc.setLocalDescription(offer);

				const localDesc = await waitForIceGatheringComplete(pc);

				const offerB64 = btoa(localDesc.sdp || "");

				const response = await fetch(
					`${import.meta.env.VITE_STREAM_URL}/stream/${cameraId}/channel/0/webrtc`,
					{
						method: "POST",
						body: new URLSearchParams({ data: offerB64 }),
					}
				);

				const answerB64 = await response.text();
				const answerSdp = atob(answerB64);

				await pc.setRemoteDescription({
					type: "answer",
					sdp: answerSdp
				});
			} catch (err) {
				console.log(err);
				alert("Ошибка загрузки видео");
			}
		}

		startWebRTC();

		return () => pc.close();
	}, [videoRef]);

	return (
		<div className={styles.CameraPage}>
			<h1 className={styles.header}>
				{cameraName}
			</h1>
			<video ref={videoRef} className={styles.video} autoPlay playsInline controls />;
		</div>
	);
};