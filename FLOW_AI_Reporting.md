# AI Reporting | Jacksonciek: Demo Flow

**Live demo:** https://ai-reporting-jacksonciek.netlify.app

## What it is

AI Reporting is an AI assistant for business reporting. Users ask questions about sales and bookkeeping data in plain language. The assistant answers with figures, charts, and Excel exports, and it cites the source report for every answer. Admins feed the data in by uploading bookkeeping PDFs. OCR extracts the transactions, the admin reviews them, and they are saved.

The full product runs on the OpenAI API (GPT-4o) with an agent that routes questions, writes SQL, plots charts, and summarizes results over a Flask backend. The public demo is a safe, self-contained version. Answers are prepared ahead of time from the sample reports, so it needs no API key, server, or database. All demo data stays in the visitor's browser.

## Two roles

| Role | What they do |
|---|---|
| **User** | Signs in, views their activity dashboard, asks the chatbot questions, checks the source documents |
| **Admin** | Signs in to the admin console, imports bookkeeping PDFs through OCR, manages transactions, resets the demo |

## Guided tour

Every time the page loads, a step-by-step guide opens. Each **Next** moves to the right page and highlights the part being explained. The tour covers both roles in 13 steps. The first step opens in the center of the screen and must be clicked to begin; the following steps sit in the bottom-right corner. Visitors can close the tour after the first step, and the animated **Demo mode** badge in the bottom-left corner replays it at any time.

## User flow

1. **Landing page.** The visitor sees the product pitch and chooses **Start login** or **Register account**.
2. **Sign in.** A ready-made demo account (Jacksonciek) signs in with one click. No password is needed.
3. **Dashboard.** It shows the number of conversations, the time of the latest one, and a 7-day chart of questions asked. **Open Chatbot** starts a conversation.
4. **Chatbot.** The visitor picks from prepared question chips instead of typing. The bot shows a typing indicator and writes its answer gradually:
   - **Sales summary:** total sales, units sold, paid vs outstanding, and the largest transaction.
   - **Top 3 categories:** a ranking with a bar chart.
   - **Sales by city:** a ranking across 10 cities with a bar chart.
   - **Unpaid transactions:** each outstanding invoice with its customer, amount, and payment status.
   - **Export to Excel:** a downloadable spreadsheet of one product category.
   - **Restricted question:** a request for database structure and passwords, which the security guardrail refuses.
5. **Sources.** Every answer names the report and page it came from. **View source** opens the PDF on that exact page. **Reset conversation** clears the chat so the visitor can start over.
6. **Knowledge base.** A documents page lists the source reports with their period and how many answers cite them. Reports open in a built-in viewer.

## Admin flow

7. **Admin sign-in.** A separate admin login uses the demo admin account (Jacksonciek-admin).
8. **OCR data intake.** The admin picks one of two sample bookkeeping PDFs and runs extraction. A progress bar moves through **Upload → OCR → Done**. The extracted rows appear for review, and the admin can correct any field before confirming.
9. **Transactions.** Confirmed rows join the transactions table. The admin can add, edit, and delete records. Each import is logged in the OCR history.
10. **Reset demo.** One button restores the original sample data and clears the history.
11. **Admin chatbot.** Admins have the same chatbot, so they can check the data right after an import.

## Suggested 3-minute demo script

1. Open the site and follow the tour for the first two steps to show the roles.
2. Sign in as the user, glance at the dashboard, and open the chatbot.
3. Ask **Top 3 categories** to show the typing effect and chart, then press **View source**.
4. Ask **Export to Excel** and download the file.
5. Ask the **restricted question** to show the guardrail.
6. Switch to admin, run OCR on a sample PDF, edit one field, and confirm.
7. Show the new rows in the transactions table, then press **Reset demo**.

## Highlights for a portfolio

- An AI chatbot that answers questions about financial data with source citations
- Charts and Excel exports generated from questions in plain language
- A security guardrail that refuses questions about internals and credentials
- OCR intake of PDF reports with human review before data is saved
- Separate user and admin experiences
- An interactive guided tour across pages for first-time visitors
- A public demo that runs without exposing any API key or backend
