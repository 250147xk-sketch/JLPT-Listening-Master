# JLPT Listening Master - Database Definition

## Database

**Name:** `jlpt_listening_master`

------------------------------------------------------------------------

## Table: users

  Column       Type           PK   NN   Description
  ------------ -------------- ---- ---- --------------
  id           INT            ✓    ✓    User ID
  name         VARCHAR(100)        ✓    User name
  email        VARCHAR(255)        ✓    Email
  password     VARCHAR(255)        ✓    Password
  membership   VARCHAR(20)              Membership
  created_at   TIMESTAMP                Created date

------------------------------------------------------------------------

## Table: questions

  Column           Type           PK   NN   Description
  ---------------- -------------- ---- ---- ----------------
  id               INT            ✓    ✓    Question ID
  jlpt_level       VARCHAR(5)          ✓    N1--N5
  category         VARCHAR(50)              Category
  question_text    TEXT                ✓    Question
  audio_file       VARCHAR(255)             Audio path
  correct_choice   INT                 ✓    Correct choice
  created_at       TIMESTAMP                Created date

------------------------------------------------------------------------

## Table: choices

  Column          Type   PK   NN   Description
  --------------- ------ ---- ---- -------------------
  id              INT    ✓    ✓    Choice ID
  question_id     INT         ✓    FK → questions.id
  choice_number   INT         ✓    Choice number
  choice_text     TEXT        ✓    Choice text

------------------------------------------------------------------------

## Table: study_history

  Column            Type        PK   NN   Description
  ----------------- ----------- ---- ---- -------------------
  id                INT         ✓    ✓    History ID
  user_id           INT              ✓    FK → users.id
  question_id       INT              ✓    FK → questions.id
  selected_choice   INT              ✓    Selected answer
  is_correct        BOOLEAN          ✓    Correct/Wrong
  score             INT                   Score
  answered_at       TIMESTAMP             Answer date

------------------------------------------------------------------------

## Table: ai_analysis

  Column           Type           PK   NN   Description
  ---------------- -------------- ---- ---- -----------------------
  id               INT            ✓    ✓    Analysis ID
  history_id       INT                 ✓    FK → study_history.id
  mistake_type     VARCHAR(100)             Mistake type
  ai_comment       TEXT                     AI explanation
  recommendation   TEXT                     Recommendation

------------------------------------------------------------------------

## Table: past_papers

  Column       Type           PK   NN   Description
  ------------ -------------- ---- ---- -------------
  id           INT            ✓    ✓    Paper ID
  paper_name   VARCHAR(100)        ✓    Paper name
  exam_year    YEAR                ✓    Exam year
  jlpt_level   VARCHAR(5)          ✓    JLPT level

------------------------------------------------------------------------

## Table: paper_questions

  Column        Type   PK   NN   Description
  ------------- ------ ---- ---- ---------------------
  id            INT    ✓    ✓    ID
  paper_id      INT         ✓    FK → past_papers.id
  question_id   INT         ✓    FK → questions.id

------------------------------------------------------------------------

## Relationships

-   users (1) → (N) study_history
-   questions (1) → (N) choices
-   questions (1) → (N) study_history
-   study_history (1) → (1) ai_analysis
-   past_papers (1) → (N) paper_questions
-   questions (1) → (N) paper_questions
