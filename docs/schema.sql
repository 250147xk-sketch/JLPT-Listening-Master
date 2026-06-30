CREATE DATABASE IF NOT EXISTS jlpt_listening_master;
USE jlpt_listening_master;

CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    membership VARCHAR(20) DEFAULT 'Free',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE questions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    jlpt_level VARCHAR(5) NOT NULL,
    category VARCHAR(50),
    question_text TEXT NOT NULL,
    audio_file VARCHAR(255),
    correct_choice INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE choices (
    id INT AUTO_INCREMENT PRIMARY KEY,
    question_id INT NOT NULL,
    choice_number INT NOT NULL,
    choice_text TEXT NOT NULL,
    FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
);

CREATE TABLE study_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    question_id INT NOT NULL,
    selected_choice INT NOT NULL,
    is_correct BOOLEAN NOT NULL,
    score INT DEFAULT 0,
    answered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
);

CREATE TABLE ai_analysis (
    id INT AUTO_INCREMENT PRIMARY KEY,
    history_id INT NOT NULL,
    mistake_type VARCHAR(100),
    ai_comment TEXT,
    recommendation TEXT,
    FOREIGN KEY (history_id) REFERENCES study_history(id) ON DELETE CASCADE
);

CREATE TABLE past_papers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    paper_name VARCHAR(100) NOT NULL,
    exam_year YEAR NOT NULL,
    jlpt_level VARCHAR(5) NOT NULL
);

CREATE TABLE paper_questions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    paper_id INT NOT NULL,
    question_id INT NOT NULL,
    FOREIGN KEY (paper_id) REFERENCES past_papers(id) ON DELETE CASCADE,
    FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
);
