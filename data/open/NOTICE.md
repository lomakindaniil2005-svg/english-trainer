# Open data used by the curriculum builder

## Vocabulary profiles

The two vocabulary CSVs required by the curriculum builder are vendored here so builds do not depend on network access at test time.

- `cefrj-vocabulary-profile-1.5.csv` — source repository `openlanguageprofiles/olp-en-cefrj`, upstream blob SHA `e89799a7f91a8ae5540e722874edf9158ef8685b`. Copyright Tono Laboratory, TUFS. Commercial and research use is permitted with proper citation; retain this notice.
- `octanove-vocabulary-profile-c1c2-1.0.csv` — source repository `openlanguageprofiles/olp-en-cefrj`, upstream blob SHA `3a0505e98c9a6ef92be32466e43de4b7f14683d0`. Octanove Labs, CC BY-SA 4.0. Adaptations and redistributed derived data must retain CC BY-SA 4.0.

Upstream terms and bibliographic references: https://github.com/openlanguageprofiles/olp-en-cefrj

## Other data

- Pronunciations (IPA) are derived from CMUdict via the `cmudict` Python package and are machine-converted, not reviewed.
- Oxford 3000/5000 lists are not vendored; they are used locally only as a cross-check and remain subject to OUP terms.
