import React, { useEffect, useState } from "react";
import StudentLayout from "./StudentLayout";
import StarRating from "../../components/StarRating";
import { EmptyState, LoadingState } from "../../components/StateBoxes";
import { getErrorMessage, reviewApi } from "../../services/api";
import { useAuth } from "../../context/AuthContext";

export default function ReviewsPage() {
  const { user, showError } = useAuth();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({ averageRating: 0, totalReviews: 0, reviews: [] });

  useEffect(() => {
    reviewApi.getForStudent(user.id)
      .then((res) => setData(res.data.data))
      .catch((error) => showError(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, [user.id, showError]);

  return (
    <StudentLayout>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem", marginBottom: "1.25rem" }}>
        <div>
          <h1 className="section-title" style={{ marginBottom: "0.2rem" }}>My Ratings &amp; Reviews</h1>
          <p style={{ margin: 0, color: "var(--muted)" }}>Feedback from peers who completed skill exchanges with you.</p>
        </div>
        <div className="card" style={{ padding: "0.75rem 1.25rem" }}>
          <StarRating rating={data.averageRating} count={data.totalReviews} />
        </div>
      </div>

      {loading ? (
        <LoadingState text="Loading reviews..." />
      ) : !data.reviews?.length ? (
        <EmptyState
          title="No reviews received yet"
          description="Complete a swap session and invite your partner to leave feedback."
        />
      ) : (
        <div className="grid grid-2">
          {data.reviews.map((r) => (
            <div key={r._id} className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong>{r.reviewer?.name || "Student"}</strong>
                <StarRating rating={r.rating} />
              </div>
              <p style={{ margin: "0.65rem 0 0" }}>{r.comment}</p>
              <div style={{ fontSize: "0.8rem", color: "var(--muted)", marginTop: "0.5rem" }}>
                {new Date(r.createdAt).toLocaleDateString()}
              </div>
            </div>
          ))}
        </div>
      )}
    </StudentLayout>
  );
}
