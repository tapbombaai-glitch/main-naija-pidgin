const saveAndNext = async () => {
  if (!audioBlob || !registeredLang) return;
  if (timer < 60) { alert(`Must be at least 60 seconds. You recorded ${timer}s.`); return; }
  setUploading(true);
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { alert("Login required"); return; }
    const form = new FormData();
    form.append("audio", audioBlob, "recording.webm");
    form.append("language", registeredLang);
    form.append("text", sentences[registeredLang]);
    const res = await fetch("/api/worker/submit-recording", {
      method: "POST",
      headers: { Authorization: `Bearer ${session.access_token}` },
      body: form,
    });
    const result = await res.json().catch(() => ({}));

    if (!res.ok || !result.success) {
      const errMsg = String(result.error || result.message || "Upload failed");

      // ONLY exact errors from the API file you pasted - confirmed invalid recording
      const isConfirmedRejection =
        /must be between/i.test(errMsg) || // Pidgin 60-65s
        /must be exactly/i.test(errMsg) || // Nigerian English exactly 60s
        /could not verify.*duration/i.test(errMsg) ||
        /unsupported audio format/i.test(errMsg) ||
        /audio file is empty/i.test(errMsg) ||
        /cannot submit/i.test(errMsg) ||
        /registered for/i.test(errMsg);

      // Daily limit = keep, not a bad recording
      const isDailyLimit = res.status === 429 || /limit has been reached/i.test(errMsg);

      if (isConfirmedRejection && !isDailyLimit) {
        showToast(`❌ ${errMsg}`);
        alert(`❌ REJECTED\n${errMsg}\n\nThis recording has been cleared. Please re-record.`);

        if (audioURL) URL.revokeObjectURL(audioURL);
        audioChunksRef.current = [];
        setAudioBlob(null);
        setAudioURL(null);
        setTimer(0);
        await loadWorkerEarnings();
        return;
      }

      if (isDailyLimit) {
        showToast(`❌ ${errMsg} - recording kept.`);
        return; // keep, no clear
      }

      throw new Error(errMsg); // 500 / unknown / network -> keep, go to catch
    }

    showToast(`✅ Submitted! Server measured ${Number(result.server_duration_seconds || timer).toFixed(1)}s. Waiting for Chairman approval.`);
    if (audioURL) URL.revokeObjectURL(audioURL);
    audioChunksRef.current = [];
    setAudioBlob(null); setAudioURL(null); setTimer(0);
    await loadWorkerEarnings();
  } catch (e: any) {
    const msg = String(e?.message || "Could not submit");
    const isNetwork = /failed to fetch/i.test(msg) || /network/i.test(msg) || /timeout/i.test(msg) || /load failed/i.test(msg);
    if (isNetwork) showToast(`❌ Network error - recording kept. Check network and tap Submit again.`);
    else showToast(`❌ ${msg}`);
    // No clear here - intentional, for network / 500
  }
  finally { setUploading(false); }
};