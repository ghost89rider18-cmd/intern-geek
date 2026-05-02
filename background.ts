console.log("🔥 Al3b ya za3tar ");

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    console.log("📩 Message received in background:", message);

    if (message.type === "GENERATE_TAILORED_CV") {
        sendResponse({
            ok: true,
            text: "Background successfully replied"
        });

        return true; // 🚨 REQUIRED
    }
});
