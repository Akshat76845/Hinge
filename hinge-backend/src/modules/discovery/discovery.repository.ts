
import { pool } from "../../db/pool";

export async function findNearbyProfiles(currentUserId: string) {
  const query = `
    WITH current_user AS (
      SELECT
        p.user_id,
        p.gender,
        p.location,
        pref.min_age,
        pref.max_age,
        pref.max_distance_km,
        pref.preferred_genders

      FROM profiles p

      JOIN user_preferences pref
        ON pref.user_id = p.user_id

      WHERE p.user_id = $1
        AND p.location IS NOT NULL
    )

    SELECT
      p.user_id,
      p.first_name,

      ROUND(
        ST_Distance(
          p.location,
          me.location
        )::numeric
      ) AS distance_meters

    FROM profiles p

    JOIN users u
      ON u.id = p.user_id

    CROSS JOIN current_user me

    JOIN user_preferences candidate_pref
      ON candidate_pref.user_id = p.user_id

    WHERE
      -- Don't show yourself
      p.user_id <> me.user_id

      -- Account and profile eligibility
      AND u.account_status = 'active'
      AND p.is_visible = TRUE
      AND p.location IS NOT NULL

      -- Geographic radius
      AND ST_DWithin(
        p.location,
        me.location,
        me.max_distance_km * 1000
      )

      -- Current user's age preference
      AND p.date_of_birth <=
        CURRENT_DATE - make_interval(years => me.min_age)

      AND p.date_of_birth >
        CURRENT_DATE - make_interval(years => me.max_age + 1)

      -- Current user's gender preference
      AND p.gender = ANY(me.preferred_genders)

      -- Candidate's reciprocal gender preference
      AND me.gender = ANY(candidate_pref.preferred_genders)

      -- Exclude blocks in either direction
      AND NOT EXISTS (
        SELECT 1
        FROM user_blocks b
        WHERE
          (b.blocker_id = me.user_id AND b.blocked_id = p.user_id)
          OR
          (b.blocker_id = p.user_id AND b.blocked_id = me.user_id)
      )

      -- Exclude profiles already shown
      AND NOT EXISTS (
        SELECT 1
        FROM discovery_impressions d
        WHERE
          d.viewer_id = me.user_id
          AND d.viewed_user_id = p.user_id
      )

    ORDER BY
      ST_Distance(p.location, me.location) ASC

    LIMIT 20;
  `;

  const result = await pool.query(query, [currentUserId]);

  return result.rows;
}
