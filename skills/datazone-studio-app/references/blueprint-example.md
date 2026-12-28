# Example blueprint: Payroll Auditor

Fictional company, synthetic data. The level of detail is the point: anyone could build the same app from it.

```markdown
# Payroll Auditor
User and moment:   payroll audit team, the week between the draft payroll and the bank cut-off
Answer sentence:   "In the December draft, 146 findings are unresolved, 9 of them critical. 1.9M would be paid
                   wrongly, with 7 days left to approve."
Loop:              find a finding → understand expected vs actual per employee → tell the responsible person and
                   fix it → a re-check proves it
What moves:        amount at risk 1.86M → 1.42M after the first two stories are fixed and re-checked
Work item:         finding F-YYMM-NNNN; new → in review → fixed → verified (set by the re-check only), or valid exception
Does not do:       "Checks the draft payroll before payment; does not change payroll."

Data:       HR master, time records, payroll results, bank file → payslip (employee × month), finding (one per
            problem), finding_line (employee × finding, expected / actual), quality_monthly. All synthetic.
Stories:    S1 F-2612-0003 an employee who left on 15 Nov is still paid: 45,325, in the bank file
            S2 F-2612-0011 night shift paid from the plan, not the time records: 63 people, 391,991
            S7 F-2612-0035 an incentive not claimed since October: 691k to gain (a saving, shown as one)
Evidence:   lines with expected and actual, the time-record export time against the cut-off, the master-data change log
Writes:     PayFinding | auditor | status, assignee, comment | list, KPIs
            PayFindingAction | app | what was done, by whom | history on the detail page
            PayMessage | auditor, drafted by Orion | recipient, text, sent | detail page
            PayRuleConfig | lead | enabled, threshold, severity | "applies at the next run"
Logic:      recheck | finding id | recalculates it, sets verified, the KPIs move
            approve_run | period | refused while critical findings are open; the button says how many
            draft_message | finding, recipient | text; never mentions other employees or a suspicion of fraud
            ai_explain | subject, language | stored text
Orion:      "Why did net pay rise at plant X?" · "Which findings block payment?" | period memo, finding explanation | messages
KPIs:       amount at risk | sum of open impact | last month | fix + re-check
            open findings, critical | count | last month | any decision
            payslips without a finding | share | target 99.5% | re-check
            days to payment | calendar | – | –
Charts:     where is the risk? | plant × category heat map | Overview
            what changed in net pay? | waterfall | Analysis
Tabs:       Overview | what stands between us and a correct payroll? | overview | open the top finding
            Period run | did every control run, do the totals agree? | control × entity matrix | approve for payment
            Findings | what do I work on next? | list → detail | decide, re-check, write to someone
            Employees | what happened to this person's pay? | list → detail | open the finding
            Analysis | where does the cost change come from? | charts | filter
            Zero errors | are we getting better, what causes the errors? | charts | open the root cause
            Rules | what is checked, how strictly? | settings | change a threshold
            Guide | how do I use this, how is it calculated? | guide | –
Settings:   29 rules with threshold and severity; a change applies at the next run and the screen says so
Assumptions: one currency; one approver; the re-check may take a minute
Cut order:  guide details → per-specialist view → outlier rules. Never: the detail page, the re-check, the messages.
```

What makes it deep is not the number of charts. It is that **approve is blocked by critical findings, a finding
is closed only by a re-check, and the re-check moves the first number on the overview.**
