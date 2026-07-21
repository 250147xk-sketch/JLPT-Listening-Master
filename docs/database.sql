-- =========================================================================
-- database.sql
-- JLPT Listening Master - full reset script
-- Run this in HeidiSQL (or `mysql -u root < database.sql`) to wipe and
-- recreate the database from scratch.
-- =========================================================================

DROP DATABASE IF EXISTS jlpt_master;
CREATE DATABASE jlpt_master CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE jlpt_master;

CREATE TABLE questions (
    id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    level          VARCHAR(5)   NOT NULL,               -- N1 - N5
    category       VARCHAR(100) NOT NULL DEFAULT '課題理解問題',
    question       TEXT         NOT NULL,
    audio_url      VARCHAR(255) DEFAULT NULL,
    choice1        VARCHAR(255) NOT NULL,
    choice2        VARCHAR(255) NOT NULL,
    choice3        VARCHAR(255) NOT NULL,
    choice4        VARCHAR(255) NOT NULL,
    correct_index  TINYINT UNSIGNED NOT NULL,            -- 0-based index into choice1..4
    script         TEXT,
    translate      TEXT,
    ai_advice      TEXT,
    created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_level (level)
) ENGINE=InnoDB;

-- ─── Sample seed data so the app works immediately, without needing Gemini ───
INSERT INTO questions
    (level, category, question, choice1, choice2, choice3, choice4, correct_index, script, translate, ai_advice)
VALUES
('N3', '課題理解問題',
 '会社で男の人と女の人が話しています。男の人はこのあと、まず何をしなければなりませんか？',
 '資料を印刷して会議室に持っていく', '取引先に確認のメールを送る', '部長にスケジュールを確認する', '午後の会議のプロジェクターを準備する',
 2,
 '女性：「あ、メールの前に、まずスケジュールを押さえておいて！」',
 'Woman: "Oh, before the email — make sure to lock in the schedule first!"',
 '「〜の前に、まず」という表現は行動の優先順位を入れ替えます。会話の最後の一言に注意しましょう。'),

('N2', '課題理解問題',
 '大学で先生と学生が話しています。学生はレポートを出す前に、まず何をしますか？',
 'そのままレポートを提出する', '参考文献のリストを追加する', '先生に締め切りを延ばしてもらう', '図書館で本を借りる',
 1,
 '先生：「内容はいいんだけど、参考文献が抜けてるから、それを足してから出して。」',
 'Teacher: "The content is good, but you\'re missing the references — add those before you submit."',
 '先生の指示の中の「〜てから」は動作の順番を表す重要な表現です。'),

('N4', '課題理解問題',
 '駅で駅員と乗客が話しています。乗客はこのあとどうしますか？',
 '次の電車を待つ', '窓口で払い戻しを受ける', 'タクシーに乗る', '違う路線に乗り換える',
 3,
 '駅員：「この電車は止まっていますので、隣のホームから出る電車をご利用ください。」',
 'Staff: "This train isn\'t running, so please use the train departing from the next platform."',
 '場所を表す言葉（隣のホーム）を聞き逃さないようにしましょう。'),

('N5', '課題理解問題',
 '女の人と男の人が話しています。二人は何時に会いますか？',
 '3時', '4時', '5時', '6時',
 2,
 '男：「4時はどう？」女：「ごめん、5時にして。」',
 'Man: "How about 4?" Woman: "Sorry, let\'s make it 5."',
 '最初に出た時間ではなく、会話の最後に訂正された時間が答えになります。');