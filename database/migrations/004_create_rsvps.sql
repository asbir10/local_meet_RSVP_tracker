CREATE TABLE IF NOT EXISTS rsvps (
  id INT AUTO_INCREMENT PRIMARY KEY,
  meetup_id INT NOT NULL,
  user_id INT NOT NULL,
  status ENUM('GOING','MAYBE','DECLINED') NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_rsvps_meetup FOREIGN KEY (meetup_id) REFERENCES meetups(id) ON DELETE CASCADE,
  CONSTRAINT fk_rsvps_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY uq_rsvp_meetup_user (meetup_id, user_id),
  INDEX idx_rsvps_meetup (meetup_id),
  INDEX idx_rsvps_user (user_id)
) ENGINE=InnoDB;
