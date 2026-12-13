import React, { useCallback, useEffect, useState } from "react";
import StudentLayout from "./StudentLayout";
import { EmptyState, LoadingState } from "../../components/StateBoxes";
import { getErrorMessage, reviewApi, swapApi } from "../../services/api";
import { useAuth } from "../../context/AuthContext";

export default function SwapRequestsPage() {
  const { user, showError, showSuccess } = useAuth();
  const [loading, setLoading] = useState(true);
  const [swaps, setSwaps] = useState([]);
  const [direction, setDirection] = useState("all");
  const [reviewForm, setReviewForm] = useState({ swapId: "", rating: 5, comment: "" });

  const loadSwaps = useCallback(async () => {
    setLoading(true);
    try {
      const res = await swapApi.list({ direction });
      setSwaps(res.data.data.swaps || []);
    } catch (error) {
      showError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [direction, showError]);

  useEffect(() => {
    loadSwaps();
  }, [loadSwaps]);

  async function handleAction(actionFn, id, msg) {
    try {
      const res = await actionFn(id);
      showSuccess(res.data.message || msg);
      loadSwaps();
    } catch (error) {
      showError(getErrorMessage(error));
    }
  }

  async function handleReviewSubmit(event) {
    event.preventDefault();
    try {
      await reviewApi.create({
        swapRequestId: reviewForm.swapId,
        rating: Number(reviewForm.rating),
        comment: reviewForm.comment
      });
      showSuccess("Review submitted!");
      setReviewForm({ swapId: "", rating: 5, comment: "" });
    } catch (error) {
      showError(getErrorMessage(error));
    }
  }

  return (
    <StudentLayout>
      <div className="toolbar" style={{ justifyContent: "space-between" }}>
        <div>
          <h1 className="section-title" style={{ marginBottom: "0.2rem" }}>Swap Requests</h1>
          <p style={{ margin: 0, color: "var(--muted)" }}>Accept, reject, cancel, confirm completion, and review exchanges.</p>
        </div>
        <select
          className="select"
          style={{ maxWidth: "200px" }}
          value={direction}
          onChange={(e) => setDirection(e.target.value)}
          aria-label="Filter swap direction"
        >
          <option value="all">All Requests</option>
          <option value="received">Received</option>
          <option value="sent">Sent</option>
        </select>
      </div>

      {loading ? (
        <LoadingState text="Loading swap requests..." />
      ) : !swaps.length ? (
        <EmptyState title="No swap requests yet" description="Discover students and propose a free skill swap." />
      ) : (
        <div className="grid grid-2">
          {swaps.map((s) => {
            const isSender = (s.fromUser?._id || s.fromUser?.id) === user.id;
            const isReceiver = (s.toUser?._id || s.toUser?.id) === user.id;
            const badgeClass =
              s.status === "completed" ? "badge-green"
                : s.status === "accepted" ? "badge-teal"
                  : s.status === "pending" ? "badge-amber"
                    : "badge-red";

            return (
              <div key={s.id} className="card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
                  <strong>
                    {s.fromUser?.name} → {s.toUser?.name}
                  </strong>
                  <span className={`badge ${badgeClass}`}>{s.status}</span>
                </div>

                <div style={{ margin: "0.5rem 0", fontSize: "0.94rem" }}>
                  Offering <strong>{s.offeredSkill}</strong> for <strong>{s.wantedSkill}</strong>
                </div>

                {s.message && (
                  <p style={{ fontSize: "0.88rem", color: "var(--muted)", margin: "0.25rem 0 0.65rem" }}>
                    &ldquo;{s.message}&rdquo;
                  </p>
                )}

                {s.status === "accepted" && (
                  <div style={{ fontSize: "0.84rem", color: "var(--muted)", marginBottom: "0.75rem" }}>
                    Confirmations: Sender {s.senderCompleted ? "✓" : "Pending"} · Receiver {s.receiverCompleted ? "✓" : "Pending"}
                  </div>
                )}

                <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                  {s.status === "pending" && isReceiver && (
                    <>
                      <button type="button" className="btn btn-success btn-sm" onClick={() => handleAction(swapApi.accept, s.id, "Accepted!")}>
                        Accept
                      </button>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => handleAction(swapApi.reject, s.id, "Rejected.")}>
                        Reject
                      </button>
                    </>
                  )}
                  {s.status === "pending" && isSender && (
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => handleAction(swapApi.cancel, s.id, "Cancelled.")}>
                      Cancel Request
                    </button>
                  )}
                  {s.status === "accepted" && (
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => handleAction(swapApi.complete, s.id, "Confirmation saved.")}>
                      Confirm Completion
                    </button>
                  )}
                  {s.status === "completed" && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setReviewForm({ swapId: s.id, rating: 5, comment: "" })}
                    >
                      Leave Review
                    </button>
                  )}
                </div>

                {reviewForm.swapId === s.id && (
                  <form onSubmit={handleReviewSubmit} style={{ marginTop: "1rem", paddingTop: "1rem", borderTop: "1px solid var(--border)" }}>
                    <div className="form-group">
                      <label htmlFor={`rating-${s.id}`}>Rating (1-5)</label>
                      <select
                        id={`rating-${s.id}`}
                        className="select"
                        value={reviewForm.rating}
                        onChange={(e) => setReviewForm({ ...reviewForm, rating: e.target.value })}
                      >
                        {[5, 4, 3, 2, 1].map((n) => (
                          <option key={n} value={n}>{n} Stars</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label htmlFor={`comment-${s.id}`}>Feedback</label>
                      <textarea
                        id={`comment-${s.id}`}
                        className="textarea"
                        required
                        minLength={2}
                        value={reviewForm.comment}
                        onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                      />
                    </div>
                    <div style={{ display: "flex", gap: "0.5rem" }}>
                      <button type="submit" className="btn btn-primary btn-sm">Submit Review</button>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => setReviewForm({ swapId: "", rating: 5, comment: "" })}>
                        Close
                      </button>
                    </div>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      )}
    </StudentLayout>
  );
}
