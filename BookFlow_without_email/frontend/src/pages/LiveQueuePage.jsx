import { useEffect, useState, useRef } from "react";
import { queueApi } from "../api/resources";
import { Card, Button, Input, Select, Badge, Spinner, EmptyState } from "../components/ui";
import { soundFx } from "../utils/audio";
import NotificationToast from "../components/NotificationToast";

export default function LiveQueuePage() {
  const [liveData, setLiveData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionMsg, setActionMsg] = useState("");
  const [actionError, setActionError] = useState("");
  const [toast, setToast] = useState(null);
  const prevCurrentTokenRef = useRef(null);

  // Staff status edit state
  const [selectedStaffId, setSelectedStaffId] = useState("");
  const [statusForm, setStatusForm] = useState({
    status: "available",
    delay_minutes: 0,
    note: "",
  });
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [callingNext, setCallingNext] = useState(false);

  const fetchLiveQueue = async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    try {
      const { data } = await queueApi.getLiveQueue();
      if (
        prevCurrentTokenRef.current !== null &&
        data.current_token !== undefined &&
        data.current_token !== prevCurrentTokenRef.current &&
        data.current_token !== null
      ) {
        soundFx.playChime();
        setToast({
          type: "chime",
          title: "Live Queue Update",
          message: `Token #${data.current_token} is now being served!`,
        });
      }
      prevCurrentTokenRef.current = data.current_token;
      setLiveData(data);

      if (data.staff_statuses && data.staff_statuses.length > 0) {
        setSelectedStaffId((prev) => prev || data.staff_statuses[0].staff_id);
      }
    } catch {
      setError("Unable to load live queue data.");
    } finally {
      if (showSpinner) setLoading(false);
    }
  };

  useEffect(() => {
    fetchLiveQueue(true);

    // Live Interval Polling every 2 seconds
    const interval = setInterval(() => {
      fetchLiveQueue(false);
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (selectedStaffId && liveData?.staff_statuses) {
      const st = liveData.staff_statuses.find((s) => s.staff_id === selectedStaffId);
      if (st && !updatingStatus) {
        setStatusForm({
          status: st.current_status,
          delay_minutes: st.delay_minutes,
          note: st.status_note || "",
        });
      }
    }
  }, [selectedStaffId]);

  const handleStaffSelect = (staffId) => {
    setSelectedStaffId(staffId);
    const st = liveData?.staff_statuses?.find((s) => s.staff_id === staffId);
    if (st) {
      setStatusForm({
        status: st.current_status,
        delay_minutes: st.delay_minutes,
        note: st.status_note || "",
      });
    }
  };

  const handleUpdateStaffStatus = async (e) => {
    e.preventDefault();
    if (!selectedStaffId) return;
    setUpdatingStatus(true);
    setActionMsg("");
    setActionError("");
    try {
      const { data } = await queueApi.updateStaffStatus(selectedStaffId, {
        status: statusForm.status,
        delay_minutes: Number(statusForm.delay_minutes),
        note: statusForm.note || undefined,
      });
      soundFx.playChime();
      setToast({ type: "chime", title: "Staff Status Updated", message: "Staff live status updated!" });
      setActionMsg("Staff live status updated!");
      setStatusForm({
        status: data.current_status,
        delay_minutes: data.delay_minutes,
        note: data.status_note || "",
      });
      await fetchLiveQueue(false);
    } catch (err) {
      soundFx.playAlert();
      setActionError(err.response?.data?.detail || "Failed to update staff status.");
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleCallNext = async () => {
    setCallingNext(true);
    setActionMsg("");
    setActionError("");
    try {
      const { data } = await queueApi.callNext(selectedStaffId || null);
      soundFx.playChime();
      setToast({ type: "chime", title: "Token Called!", message: `Token #${data.token_number} called for ${data.customer_name}!` });
      setActionMsg(`Token #${data.token_number} called for ${data.customer_name}!`);
      fetchLiveQueue(false);
    } catch (err) {
      soundFx.playAlert();
      setActionError(err.response?.data?.detail || "No waiting tokens to call.");
    } finally {
      setCallingNext(false);
    }
  };

  const handleTokenAction = async (actionType, apptId, tokenNum) => {
    setActionMsg("");
    setActionError("");
    try {
      if (actionType === "start") {
        await queueApi.startServing(apptId);
        soundFx.playChime();
        setToast({ type: "chime", title: "Serving Started", message: `Token #${tokenNum} is now IN PROGRESS.` });
        setActionMsg(`Token #${tokenNum} is now IN PROGRESS.`);
      } else if (actionType === "complete") {
        await queueApi.completeServing(apptId);
        soundFx.playSuccess();
        setToast({ type: "success", title: "Appointment Completed", message: `Token #${tokenNum} marked DONE and appointment completed!` });
        setActionMsg(`Token #${tokenNum} marked DONE.`);
      } else if (actionType === "skip") {
        await queueApi.skipToken(apptId);
        soundFx.playAlert();
        setToast({ type: "alert", title: "Token Skipped", message: `Token #${tokenNum} SKIPPED.` });
        setActionMsg(`Token #${tokenNum} SKIPPED.`);
      }
      fetchLiveQueue(false);
    } catch (err) {
      soundFx.playAlert();
      setActionError(err.response?.data?.detail || "Action failed.");
    }
  };

  const getQueueStatusBadge = (qStatus) => {
    switch (qStatus) {
      case "in_progress":
        return <Badge tone="sage">● In Progress</Badge>;
      case "called":
        return <Badge tone="ember">📢 Called</Badge>;
      case "waiting":
        return <Badge tone="dusk">⏳ Waiting</Badge>;
      case "done":
        return <Badge tone="sage">✓ Completed</Badge>;
      case "skipped":
        return <Badge tone="clay">✕ Skipped</Badge>;
      default:
        return <Badge tone="dusk">{qStatus}</Badge>;
    }
  };

  const getStaffStatusBadge = (sStatus) => {
    switch (sStatus) {
      case "available":
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sage-50 text-sage-700 border border-sage-200">🟢 Available</span>;
      case "delayed":
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-ember-50 text-ember-700 border border-ember-200">⚠️ Delayed</span>;
      case "on_break":
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-dusk-100 text-dusk-700 border border-dusk-200">☕ On Break</span>;
      case "offline":
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-clay-50 text-clay-700 border border-clay-200">🔴 Offline</span>;
      default:
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-dusk-50 text-dusk-600 border border-dusk-200">Not Started</span>;
    }
  };

  if (loading && !liveData) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header & Live Polling Indicator */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-2xl font-bold text-ink">Live Queue & Token Track</h1>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-50 px-2.5 py-1 text-xs font-semibold text-sage-700 border border-sage-200">
              <span className="h-2 w-2 rounded-full bg-sage-500 animate-ping" /> ● Live Sync (2s)
            </span>
          </div>
          <p className="text-sm text-dusk-500 mt-0.5">
            Real-time token tracking so no one waits blind.
          </p>
        </div>

        <Button
          variant="primary"
          onClick={handleCallNext}
          disabled={callingNext}
          className="shadow-md py-2.5 px-4 font-semibold self-start sm:self-auto"
        >
          📢 Call Next Token
        </Button>
      </div>

      {/* Action Messages */}
      {actionMsg && <div className="rounded-lg bg-sage-50 border border-sage-200 p-3 text-sm text-sage-800 font-medium">{actionMsg}</div>}
      {actionError && <div className="rounded-lg bg-clay-50 border border-clay-200 p-3 text-sm text-clay-800 font-medium">{actionError}</div>}
      {error && <div className="rounded-lg bg-clay-50 border border-clay-200 p-3 text-sm text-clay-800 font-medium">{error}</div>}

      {/* Hero Metrics Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {/* Current Token Hero Card */}
        <Card className="col-span-1 sm:col-span-2 bg-gradient-to-br from-dusk-900 to-ink p-5 text-paper shadow-lg">
          <div className="text-xs font-medium uppercase tracking-wider text-dusk-300">Now Serving Token</div>
          <div className="mt-2 flex items-baseline gap-3">
            <span className="font-display text-4xl font-extrabold text-white">
              {liveData?.current_token !== null && liveData?.current_token !== undefined
                ? `#${liveData.current_token}`
                : "—"}
            </span>
            <span className="text-xs font-semibold text-sage-400 bg-sage-500/20 px-2.5 py-0.5 rounded-full border border-sage-500/30">
              Active Session
            </span>
          </div>
          <p className="mt-3 text-xs text-dusk-300">
            {liveData?.business_name} • Real-Time Token Monitor
          </p>
        </Card>

        {/* Next Token */}
        <Card className="p-4 flex flex-col justify-between">
          <div className="text-xs font-medium uppercase tracking-wider text-dusk-400">Next Up</div>
          <div className="mt-1 font-display text-2xl font-bold text-ink">
            {liveData?.next_token ? `#${liveData.next_token}` : "None"}
          </div>
          <div className="text-[11px] text-dusk-400 mt-2">Next in line to be called</div>
        </Card>

        {/* Patients Waiting */}
        <Card className="p-4 flex flex-col justify-between">
          <div className="text-xs font-medium uppercase tracking-wider text-dusk-400">Patients Waiting</div>
          <div className="mt-1 font-display text-2xl font-bold text-ink">
            {liveData?.waiting_count ?? 0}
          </div>
          <div className="text-[11px] text-dusk-400 mt-2">Checked-in today</div>
        </Card>

        {/* Rolling Avg Consultation Time */}
        <Card className="p-4 flex flex-col justify-between">
          <div className="text-xs font-medium uppercase tracking-wider text-dusk-400">Avg Consult Time</div>
          <div className="mt-1 font-display text-2xl font-bold text-sage-700">
            {liveData?.avg_consultation_minutes ?? 15} <span className="text-sm font-normal text-dusk-500">min</span>
          </div>
          <div className="text-[11px] text-dusk-400 mt-2">Rolling average today</div>
        </Card>
      </div>

      {/* Staff Live Status Control Widget */}
      <Card className="p-5 border border-dusk-200">
        <h2 className="font-display text-base font-bold text-ink mb-3">🩺 Staff Status & Delay Controls</h2>
        
        {liveData?.staff_statuses && liveData.staff_statuses.length > 0 ? (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-3 border-b border-dusk-100 pb-3">
              {liveData.staff_statuses.map((st) => (
                <button
                  key={st.staff_id}
                  type="button"
                  onClick={() => handleStaffSelect(st.staff_id)}
                  className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium transition-all ${
                    selectedStaffId === st.staff_id
                      ? "bg-dusk-900 text-white shadow-sm"
                      : "bg-dusk-50 text-dusk-700 hover:bg-dusk-100"
                  }`}
                >
                  <span className="font-semibold">{st.staff_name}</span>
                  {getStaffStatusBadge(st.current_status)}
                </button>
              ))}
            </div>

            {selectedStaffId && (
              <form onSubmit={handleUpdateStaffStatus} className="grid grid-cols-1 gap-4 sm:grid-cols-4 items-end bg-dusk-50/60 p-4 rounded-xl border border-dusk-100">
                <Select
                  label="Doctor / Staff Status"
                  value={statusForm.status}
                  onChange={(e) => setStatusForm({ ...statusForm, status: e.target.value })}
                >
                  <option value="available">🟢 Available (On Time)</option>
                  <option value="delayed">⚠️ Delayed (Running Late)</option>
                  <option value="on_break">☕ On Break</option>
                  <option value="offline">🔴 Offline / Finished</option>
                </Select>

                <Input
                  label="Delay (Minutes)"
                  type="number"
                  min={0}
                  max={240}
                  value={statusForm.delay_minutes}
                  onChange={(e) => setStatusForm({ ...statusForm, delay_minutes: e.target.value })}
                  placeholder="0"
                />

                <Input
                  label="Status Note (Optional)"
                  placeholder="e.g. Emergency surgery running long"
                  value={statusForm.note}
                  onChange={(e) => setStatusForm({ ...statusForm, note: e.target.value })}
                />

                <Button type="submit" disabled={updatingStatus} variant="primary" className="py-2.5">
                  {updatingStatus ? "Updating..." : "Update Live Status"}
                </Button>
              </form>
            )}
          </div>
        ) : (
          <p className="text-xs text-dusk-500">No active staff members registered for status controls.</p>
        )}
      </Card>

      {/* Active & Pending Tokens Queue Card */}
      {(() => {
        const pendingTokens = liveData?.queue_list?.filter((item) =>
          ["waiting", "called", "in_progress"].includes(item.queue_status)
        ) || [];

        const completedTokens = liveData?.queue_list?.filter((item) =>
          ["done", "skipped"].includes(item.queue_status)
        ) || [];

        return (
          <div className="flex flex-col gap-6">
            {/* 1. Active & Pending Tokens Queue */}
            <Card className="p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-display text-base font-bold text-ink">⏳ Active & Pending Tokens Queue</h2>
                  <p className="text-xs text-dusk-500">Live patients currently waiting or receiving consultation.</p>
                </div>
                <Badge tone="ember">{pendingTokens.length} Active Waiting</Badge>
              </div>

              {pendingTokens.length > 0 ? (
                <div className="max-h-[420px] overflow-y-auto pr-0.5">
                  {/* Desktop Table View */}
                  <div className="hidden md:block border border-dusk-100 rounded-xl">
                    <table className="w-full text-left text-xs text-ink">
                      <thead className="bg-dusk-50 text-dusk-500 uppercase tracking-wider font-semibold sticky top-0 z-10 shadow-sm">
                        <tr>
                          <th className="p-3">Token #</th>
                          <th className="p-3">Customer Name</th>
                          <th className="p-3">Service</th>
                          <th className="p-3">Staff</th>
                          <th className="p-3">Status</th>
                          <th className="p-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-dusk-100 font-medium">
                        {pendingTokens.map((item) => (
                          <tr key={item.appointment_id} className="hover:bg-dusk-50/50 transition-colors">
                            <td className="p-3 font-display font-bold text-sm text-ink">
                              #{item.token_number}
                            </td>
                            <td className="p-3 font-semibold text-ink-soft">
                              {item.customer_name}
                            </td>
                            <td className="p-3 text-dusk-600">{item.service_name}</td>
                            <td className="p-3 text-dusk-500">{item.staff_name || "Any Staff"}</td>
                            <td className="p-3">{getQueueStatusBadge(item.queue_status)}</td>
                            <td className="p-3 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                {item.queue_status === "waiting" && (
                                  <Button
                                    variant="outline"
                                    onClick={() => handleTokenAction("start", item.appointment_id, item.token_number)}
                                    className="py-1 px-2.5 text-[11px] border-blue-200 text-blue-700 hover:bg-blue-50"
                                  >
                                    ▶ Start
                                  </Button>
                                )}
                                {(item.queue_status === "called" || item.queue_status === "in_progress") && (
                                  <Button
                                    variant="outline"
                                    onClick={() => handleTokenAction("complete", item.appointment_id, item.token_number)}
                                    className="py-1 px-3 text-[11px] font-semibold border-sage-300 text-sage-800 bg-sage-50 hover:bg-sage-100 shadow-sm"
                                  >
                                    ✓ Mark as Completed
                                  </Button>
                                )}
                                {item.queue_status !== "done" && item.queue_status !== "skipped" && (
                                  <Button
                                    variant="ghost"
                                    onClick={() => handleTokenAction("skip", item.appointment_id, item.token_number)}
                                    className="py-1 px-2 text-[11px] text-clay-600 hover:bg-clay-50"
                                  >
                                    Skip
                                  </Button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Touch-Friendly Card View */}
                  <div className="flex flex-col gap-3 md:hidden">
                    {pendingTokens.map((item) => (
                      <div key={item.appointment_id} className="rounded-xl border border-dusk-200 bg-white p-3.5 shadow-sm">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-display font-extrabold text-base text-ink bg-dusk-50 px-2.5 py-1 rounded-lg border border-dusk-200">
                            Token #{item.token_number}
                          </span>
                          {getQueueStatusBadge(item.queue_status)}
                        </div>
                        <div className="text-sm font-semibold text-ink mb-0.5">{item.customer_name}</div>
                        <div className="text-xs text-dusk-500 mb-3">
                          {item.service_name} {item.staff_name ? `· ${item.staff_name}` : ""}
                        </div>
                        <div className="flex items-center gap-2 pt-2 border-t border-dusk-100">
                          {item.queue_status === "waiting" && (
                            <Button
                              variant="outline"
                              onClick={() => handleTokenAction("start", item.appointment_id, item.token_number)}
                              className="flex-1 py-2 text-xs border-blue-200 text-blue-700 bg-blue-50"
                            >
                              ▶ Start
                            </Button>
                          )}
                          {(item.queue_status === "called" || item.queue_status === "in_progress") && (
                            <Button
                              variant="outline"
                              onClick={() => handleTokenAction("complete", item.appointment_id, item.token_number)}
                              className="flex-1 py-2 text-xs font-bold border-sage-300 text-sage-800 bg-sage-50"
                            >
                              ✓ Mark as Completed
                            </Button>
                          )}
                          {item.queue_status !== "done" && item.queue_status !== "skipped" && (
                            <Button
                              variant="ghost"
                              onClick={() => handleTokenAction("skip", item.appointment_id, item.token_number)}
                              className="py-2 px-3 text-xs text-clay-600 hover:bg-clay-50"
                            >
                              Skip
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <EmptyState
                  title="No Active Waiting Tokens"
                  description="All checked-in patients have been served for today."
                />
              )}
            </Card>

            {/* 2. Completed & Processed Tokens */}
            <Card className="p-5 border border-sage-200/60 bg-sage-50/10">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-display text-base font-bold text-ink">✅ Completed & Processed Tokens</h2>
                  <p className="text-xs text-dusk-500">Patients who have finished consultation or were skipped today.</p>
                </div>
                <Badge tone="sage">{completedTokens.length} Completed</Badge>
              </div>

              {completedTokens.length > 0 ? (
                <div className="max-h-[350px] overflow-y-auto pr-0.5">
                  {/* Desktop Table View */}
                  <div className="hidden md:block border border-dusk-100 rounded-xl bg-white">
                    <table className="w-full text-left text-xs text-ink">
                      <thead className="bg-dusk-50 text-dusk-500 uppercase tracking-wider font-semibold sticky top-0 z-10 shadow-sm">
                        <tr>
                          <th className="p-3">Token #</th>
                          <th className="p-3">Customer Name</th>
                          <th className="p-3">Service</th>
                          <th className="p-3">Staff</th>
                          <th className="p-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-dusk-100 font-medium">
                        {completedTokens.map((item) => (
                          <tr key={item.appointment_id} className="hover:bg-dusk-50/50 transition-colors">
                            <td className="p-3 font-display font-bold text-sm text-ink">
                              #{item.token_number}
                            </td>
                            <td className="p-3 font-semibold text-ink-soft">
                              {item.customer_name}
                            </td>
                            <td className="p-3 text-dusk-600">{item.service_name}</td>
                            <td className="p-3 text-dusk-500">{item.staff_name || "Any Staff"}</td>
                            <td className="p-3">{getQueueStatusBadge(item.queue_status)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Touch-Friendly Card View */}
                  <div className="flex flex-col gap-2.5 md:hidden">
                    {completedTokens.map((item) => (
                      <div key={item.appointment_id} className="rounded-xl border border-dusk-200 bg-white p-3 shadow-sm flex items-center justify-between">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-display font-bold text-sm text-ink bg-dusk-50 px-2 py-0.5 rounded border border-dusk-200">
                              #{item.token_number}
                            </span>
                            <span className="text-sm font-semibold text-ink-soft">{item.customer_name}</span>
                          </div>
                          <div className="text-xs text-dusk-500">
                            {item.service_name} {item.staff_name ? `· ${item.staff_name}` : ""}
                          </div>
                        </div>
                        <div>{getQueueStatusBadge(item.queue_status)}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-dusk-400 py-2">No completed tokens yet today.</p>
              )}
            </Card>
          </div>
        );
      })()}

      <NotificationToast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
