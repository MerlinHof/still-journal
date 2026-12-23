/* English source phrases are stable UI keys. Never translate values/IDs at rest.
 * Translate display labels before escaping HTML. Interpolated values are not
 * translated, so a person's name and original writing stay exactly as entered. */
const messages = {
 "Resolutions":["Vorsätze", "Résolutions"],
 "Opened letter":["Geöffneter Brief", "Lettre ouverte"],
 "Open letter":["Brief öffnen", "Ouvrir la lettre"],
 "A letter is ready for you":["Ein Brief wartet auf dich", "Une lettre t’attend"],
 "A dream you made real":["Ein Traum, den du verwirklicht hast", "Un rêve que tu as réalisé"],
 "A thought worth keeping":["Ein Gedanke, den du festhalten möchtest", "Une pensée à conserver"],

 "Life":["Leben", "Vie"],
 "Life view":["Lebensbereich", "Espace de vie"],
 "Notes":["Notizen", "Notes"],
 "Text note":["Textnotiz", "Note de texte"],
 "List":["Liste", "Liste"],
 "Checklist":["Checkliste", "Liste à cocher"],
 "Give your note a name.":["Gib deiner Notiz einen Namen.", "Donne un nom à ta note."],
 "e.g. Places to visit":["z. B. Reiseziele", "p. ex. Lieux à visiter"],
 "Note type":["Notiztyp", "Type de note"],
 "Create note":["Notiz erstellen", "Créer une note"],
 "Untitled note":["Unbenannte Notiz", "Note sans titre"],
 "An empty page.":["Eine leere Seite.", "Une page vide."],
 "No matching notes.":["Keine passenden Notizen.", "Aucune note correspondante."],
 "A place for your thoughts.":["Ein Ort für deine Gedanken.", "Un espace pour tes pensées."],
 "Try another search.":["Versuche eine andere Suche.", "Essaie une autre recherche."],
 "Keep a little collection of anything you love.":["Sammle, was dir am Herzen liegt.", "Rassemble ce qui te tient à cœur."],
 "New note":["Neue Notiz", "Nouvelle note"],
 "Complete item {number}":["Eintrag {number} abhaken", "Cocher l’élément {number}"],
 "Item {number}":["Eintrag {number}", "Élément {number}"],
 "Add an item":["Eintrag hinzufügen", "Ajouter un élément"],
 "Remove item {number}":["Eintrag {number} entfernen", "Retirer l’élément {number}"],
 "All notes":["Alle Notizen", "Toutes les notes"],
 "Your note":["Deine Notiz", "Ta note"],
 "Write whatever is on your mind…":["Schreib auf, was dich beschäftigt…", "Écris ce qui te vient à l’esprit…"],
 "Search resolutions":["Vorsätze suchen", "Chercher des résolutions"],
 "Search notes":["Notizen suchen", "Chercher des notes"],
 "Another device edited this note. Your changes are in Recovered drafts.":["Ein anderes Gerät hat diese Notiz bearbeitet. Deine Änderungen findest du unter Wiederhergestellte Entwürfe.", "Un autre appareil a modifié cette note. Tes changements sont dans les brouillons récupérés."],
 "Remove this note?":["Diese Notiz entfernen?", "Supprimer cette note ?"],

 "Wishes by month":["Wünsche nach Monat","Souhaits par mois"],
 "Bucket list":["Bucketlist", "Liste de rêves"],
 "Things you would love to experience.":["Dinge, die du einmal erleben möchtest.", "Ce que tu aimerais vivre un jour."],
 "Add a wish":["Wunsch hinzufügen", "Ajouter un souhait"],
 "Wishes fulfilled":["Erfüllte Wünsche", "Souhaits réalisés"],
 "Someday":["Irgendwann", "Un jour"],
 "Fulfilled":["Erfüllt", "Réalisés"],
 "{count} wish":["{count} Wunsch", "{count} souhait"],
 "{count} wishes":["{count} Wünsche", "{count} souhaits"],
 "{count} wish fulfilled":["{count} erfüllter Wunsch", "{count} souhait réalisé"],
 "{count} wishes fulfilled":["{count} erfüllte Wünsche", "{count} souhaits réalisés"],
 "Room for new dreams.":["Platz für neue Träume.", "De la place pour de nouveaux rêves."],
 "What’s something you’ve always wanted to do?":["Was wolltest du schon immer einmal tun?", "Qu’as-tu toujours rêvé de faire ?"],
 "Mark {wish} as unfinished":["{wish} als unerfüllt markieren", "Marquer {wish} comme non réalisé"],
 "Mark {wish} as fulfilled":["{wish} als erfüllt markieren", "Marquer {wish} comme réalisé"],
 "Edit completion date":["Datum bearbeiten", "Modifier la date de réalisation"],
 "Add a date":["Datum hinzufügen", "Ajouter une date"],
 "Your wish":["Dein Wunsch", "Ton souhait"],
 "Something you dream of doing":["Etwas, wovon du träumst", "Quelque chose dont tu rêves"],
 "Completion date (optional)":["Erfüllt am (optional)", "Date de réalisation (facultative)"],
 "Bucket list moments":["Erfüllte Träume", "Rêves réalisés"],
 "No dated wishes fulfilled in this period.":["Keine datierten erfüllten Wünsche in diesem Zeitraum.", "Aucun souhait daté réalisé pendant cette période."],
 "{count} fulfilled wish has no date.":["{count} erfüllter Wunsch ohne Datum.", "{count} souhait réalisé sans date."],
 "{count} fulfilled wishes have no date.":["{count} erfüllte Wünsche ohne Datum.", "{count} souhaits réalisés sans date."],
 "A little room for adventure":["Ein bisschen Platz für Abenteuer", "Un peu de place pour l’aventure"],
 "What would you love to do someday?":["Was möchtest du irgendwann erleben?", "Que voudrais-tu vivre un jour ?"],
 "Is there a wish you could make room for soon?":["Gibt es einen Wunsch, für den du bald Raum schaffen könntest?", "Y a-t-il un souhait auquel tu pourrais bientôt faire de la place ?"],
 "Save a few dreams for the years ahead.":["Halte ein paar Träume für die kommenden Jahre fest.", "Garde quelques rêves pour les années à venir."],
 "Edit wish":["Wunsch bearbeiten", "Modifier le souhait"],
 "Remove this wish?":["Diesen Wunsch entfernen?", "Retirer ce souhait ?"],
 "Choose a valid date, not in the future.":["Wähle ein gültiges Datum, das nicht in der Zukunft liegt.", "Choisis une date valide, pas dans le futur."],
 "This wish changed on another device. Your edit is in Recovered drafts.":["Dieser Wunsch wurde auf einem anderen Gerät geändert. Deine Änderung liegt in den wiederhergestellten Entwürfen.", "Ce souhait a changé sur un autre appareil. Ta modification est dans les brouillons récupérés."],

 "Last 7 days":["Letzte 7 Tage","7 derniers jours"],
 "A letter to your future self":["Ein Brief an dein zukünftiges Ich","Une lettre à ton futur toi"],
 "What would you like to tell yourself a few months from now?":["Was würdest du dir in ein paar Monaten gern sagen?","Qu’aimerais-tu te dire dans quelques mois ?"],
 "Give this chapter a name":["Gib diesem Kapitel einen Namen","Donne un nom à ce chapitre"],
 "Is there a part of your life you’d like to remember as a chapter?":["Gibt es eine Zeit in deinem Leben, die du als eigenes Kapitel festhalten möchtest?","Y a-t-il une période de ta vie dont tu aimerais faire un chapitre ?"],
 "Look back through your journal":["Blättere in deinem Journal","Feuillette ton journal"],
 "Pick a page you haven’t visited in a while.":["Wähle eine Seite, die du schon länger nicht gelesen hast.","Choisis une page que tu n’as pas relue depuis longtemps."],
 "Delete {tracker}?":["{tracker} löschen?","Supprimer {tracker} ?"],
 "Delete tracker":["Tracker löschen","Supprimer le suivi"],
 "Delete permanently":["Endgültig löschen","Supprimer définitivement"],
 "Tracker deleted":["Tracker gelöscht","Suivi supprimé"],
 "This permanently deletes this tracker, its past answers and notes, and its carpet plot. To keep the history, turn off the tracker instead.":["Tracker, bisherige Antworten und Notizen sowie das Diagramm werden endgültig gelöscht. Wenn du den Verlauf behalten willst, schalte den Tracker stattdessen aus.","Le suivi, ses réponses et notes passées, ainsi que son graphique seront définitivement supprimés. Pour garder l’historique, désactive plutôt le suivi."],
 "Questions that depend on this tracker will be turned off. Their history will stay.":["Abhängige Fragen werden ausgeschaltet. Ihr Verlauf bleibt erhalten.","Les questions qui dépendent de ce suivi seront désactivées. Leur historique sera conservé."],
 "Backups you already saved are not changed.":["Bereits gespeicherte Backups werden nicht geändert.","Les sauvegardes déjà enregistrées ne sont pas modifiées."],
 "Done":["Fertig","Terminé"],
 "Still on GitHub":["Still auf GitHub","Still sur GitHub"],
 "Another device edited these goals. Your changes are in Recovered drafts.":["Ein anderes Gerät hat diese Ziele geändert. Deine Änderungen findest du unter Wiederhergestellte Entwürfe.","Un autre appareil a modifié ces objectifs. Tes changements sont dans les brouillons récupérés."],
 "Cancel":["Abbrechen","Annuler"],
 "New Year’s resolutions":["Neujahrsvorsätze", "Résolutions du Nouvel An"],
 "Resolutions for {year}":["Vorsätze für {year}", "Résolutions pour {year}"],
 "What would you like to make more room for?":["Wofür möchtest du mehr Raum schaffen?", "À quoi voudrais-tu faire plus de place ?"],
 "A note from your earlier self":["Eine Notiz von deinem früheren Ich", "Une note de la personne que tu étais"],
 "Not now":["Nicht jetzt", "Pas maintenant"],
 "Add a goal":["Ein Ziel hinzufügen","Ajouter un objectif"],
 "Read your resolutions":["Deine Vorsätze lesen","Lire tes résolutions"],
 "Goal {number}":["Ziel {number}","Objectif {number}"],
 "Remove goal {number}":["Ziel {number} entfernen","Supprimer l’objectif {number}"],
 "Add at least one goal.":["Füge mindestens ein Ziel hinzu.","Ajoute au moins un objectif."],
 "No matching resolutions.":["Keine passenden Vorsätze.","Aucune résolution correspondante."],
 "This note changed on another device. Reopen it before editing.":["Diese Notiz wurde auf einem anderen Gerät geändert. Öffne sie erneut, bevor du sie bearbeitest.", "Cette note a changé sur un autre appareil. Ouvre-la à nouveau avant de la modifier."],
 "Lock on every reload":["Bei jedem Neuladen sperren", "Verrouiller à chaque rechargement"],
 "Require your password each time Still opens or reloads, on every device.":["Fragt beim Öffnen oder Neuladen auf jedem Gerät nach deinem Passwort.", "Demande ton mot de passe à chaque ouverture ou rechargement, sur tous tes appareils."],

 "Show password":["Passwort anzeigen","Afficher le mot de passe"],
 "Hide password":["Passwort verbergen","Masquer le mot de passe"],
 "Enter your first name.":["Gib deinen Vornamen ein.","Saisis ton prénom."],
 "Your order":["Deine Reihenfolge","Ton ordre"],
 "Move earlier":["Nach vorne verschieben","Déplacer vers le début"],
 "Move later":["Nach hinten verschieben","Déplacer vers la fin"],
 "Reorder chart":["Diagramm verschieben","Déplacer le graphique"],
 "Chart order saved.":["Reihenfolge gespeichert.","Ordre enregistré."],

 "+ Add option": [
  "+ Option hinzufügen",
  "+ Ajouter une option"
 ],
 "A day to remember.": [
  "Ein Tag zum Erinnern.",
  "Un jour dont se souvenir."
 ],
 "A quiet place for your life.": [
  "Ein ruhiger Ort für dein Leben.",
  "Un espace paisible pour ta vie."
 ],
 "A small moment, a feeling, a thought…": [
  "Ein kleiner Moment, ein Gefühl, ein Gedanke …",
  "Un petit moment, une émotion, une pensée…"
 ],
 "A tracker with dependent questions must remain unconditional.": [
  "Eine Frage mit Folgefragen darf keine eigene Bedingung haben.",
  "Une question dont dépendent d’autres questions doit rester inconditionnelle."
 ],
 "Account & privacy": [
  "Konto & Datenschutz",
  "Compte et confidentialité"
 ],
 "Add a private note": [
  "Private Notiz hinzufügen",
  "Ajouter une note privée"
 ],
 "Add daily calendar reminder": [
  "Tägliche Kalendererinnerung hinzufügen",
  "Ajouter un rappel quotidien au calendrier"
 ],
 "All": [
  "Alle",
  "Tout"
 ],
 "Already have an account?": [
  "Du hast schon ein Konto?",
  "Tu as déjà un compte ?"
 ],
 "Always ask": [
  "Immer fragen",
  "Toujours poser la question"
 ],
 "An intention for tomorrow (optional)": [
  "Ein Vorsatz für morgen (optional)",
  "Une intention pour demain (facultatif)"
 ],
 "An optional quiet reminder in your own calendar. No streaks or missed-day notifications.": [
  "Eine sanfte Erinnerung in deinem eigenen Kalender, wenn du möchtest. Keine Serien oder Hinweise auf verpasste Tage.",
  "Un rappel discret dans ton calendrier, si tu le souhaites. Pas de séries ni de notifications pour les jours manqués."
 ],
 "Another question": [
  "Eine weitere Frage",
  "Une autre question"
 ],
 "Answer options": [
  "Antwortmöglichkeiten",
  "Options de réponse"
 ],
 "Answer type": [
  "Antworttyp",
  "Type de réponse"
 ],
 "Appearance": [
  "Erscheinungsbild",
  "Apparence"
 ],
 "Ask only after another answer (optional)": [
  "Nur nach einer bestimmten Antwort fragen (optional)",
  "Poser selon une réponse précédente (facultatif)"
 ],
 "At least 12 characters": [
  "Mindestens 12 Zeichen",
  "Au moins 12 caractères"
 ],
 "Attach photo or audio": [
  "Foto oder Audio hinzufügen",
  "Joindre une photo ou un enregistrement"
 ],
 "Backup exceeds the 100 MB browser import limit.": [
  "Das Backup überschreitet das Importlimit von 100 MB.",
  "La sauvegarde dépasse la limite d’importation de 100 Mo."
 ],
 "Backup restored locally; syncing encrypted records.": [
  "Backup lokal wiederhergestellt. Verschlüsselte Daten werden synchronisiert.",
  "Sauvegarde restaurée sur cet appareil. Synchronisation des données chiffrées."
 ],
 "Begin anywhere…": [
  "Fang an, wo du magst …",
  "Commence où tu veux…"
 ],
 "Begin today’s ritual": [
  "Heutiges Ritual beginnen",
  "Commencer le rituel du jour"
 ],
 "Calendar": [
  "Kalender",
  "Calendrier"
 ],
 "Category": [
  "Kategorie",
  "Catégorie"
 ],
 "Choose a PNG, JPEG, WebP, GIF or audio file.": [
  "Wähle eine PNG-, JPEG-, WebP-, GIF- oder Audiodatei.",
  "Choisis un fichier PNG, JPEG, WebP, GIF ou audio."
 ],
 "Choose a date": [
  "Datum auswählen",
  "Choisir une date"
 ],
 "Choose an attachment smaller than 700 KB.": [
  "Wähle eine Datei unter 700 KB.",
  "Choisis une pièce jointe de moins de 700 Ko."
 ],
 "Choose at least one triggering answer.": [
  "Wähle mindestens eine Antwort als Auslöser.",
  "Choisis au moins une réponse déclencheuse."
 ],
 "Close": [
  "Abschließen",
  "Conclure"
 ],
 "Close dialog": [
  "Dialog schließen",
  "Fermer la fenêtre"
 ],
 "Close the day": [
  "Tag abschließen",
  "Clore la journée"
 ],
 "Closing the day": [
  "Den Tag abschließen",
  "Clore la journée"
 ],
 "Compare": [
  "Vergleichen",
  "Comparer"
 ],
 "Compare mood to": [
  "Stimmung vergleichen mit",
  "Comparer l’humeur avec"
 ],
 "Compare previous year": [
  "Mit dem Vorjahr vergleichen",
  "Comparer avec l’année précédente"
 ],
 "Completed": [
  "Abgeschlossen",
  "Terminé"
 ],
 "Completed journal days": [
  "Abgeschlossene Tage",
  "Jours terminés"
 ],
 "Continue": [
  "Weiter",
  "Continuer"
 ],
 "Continue your ritual": [
  "Ritual fortsetzen",
  "Reprendre le rituel"
 ],
 "Could not decrypt backup.": [
  "Backup konnte nicht entschlüsselt werden.",
  "Impossible de déchiffrer la sauvegarde."
 ],
 "Create a new tracker to change the type of recorded answers.": [
  "Lege eine neue Frage an, um den Antworttyp zu ändern.",
  "Crée une nouvelle question pour changer le type de réponse."
 ],
 "Create account": [
  "Konto erstellen",
  "Créer un compte"
 ],
 "Customize trackers": [
  "Fragen anpassen",
  "Personnaliser les questions"
 ],
 "Daily journal": [
  "Tagebucheintrag",
  "Page de journal"
 ],
 "Daily observations": [
  "Tägliche Beobachtungen",
  "Observations quotidiennes"
 ],
 "Daily question": [
  "Tägliche Frage",
  "Question quotidienne"
 ],
 "Daily ritual": [
  "Tägliches Ritual",
  "Rituel quotidien"
 ],
 "Daily ritual reminder": [
  "Erinnerung ans tägliche Ritual",
  "Rappel du rituel quotidien"
 ],
 "Daily trackers": [
  "Tägliche Fragen",
  "Questions quotidiennes"
 ],
 "Day moved to trash. You can restore it.": [
  "Tag in den Papierkorb verschoben. Du kannst ihn wiederherstellen.",
  "Journée déplacée dans la corbeille. Tu peux la restaurer."
 ],
 "Day restored.": [
  "Tag wiederhergestellt.",
  "Journée restaurée."
 ],
 "Days remembered": [
  "Festgehaltene Tage",
  "Jours consignés"
 ],
 "Description": [
  "Beschreibung",
  "Description"
 ],
 "Device edits preserved when a sync conflict was resolved. Restoring a draft creates a new edit.": [
  "Lokale Entwürfe, die bei einem Konflikt erhalten blieben. Wiederherstellen legt eine neue Version an.",
  "Brouillons conservés lors d’un conflit de synchronisation. Les restaurer crée une nouvelle version."
 ],
 "Device version": [
  "Version dieses Geräts",
  "Version de cet appareil"
 ],
 "Draft": [
  "Entwurf",
  "Brouillon"
 ],
 "Draft restored as a new edit.": [
  "Entwurf als neue Version wiederhergestellt.",
  "Brouillon restauré dans une nouvelle version."
 ],
 "Edit": [
  "Bearbeiten",
  "Modifier"
 ],
 "Edit this day": [
  "Diesen Tag bearbeiten",
  "Modifier cette journée"
 ],
 "Edit tracker": [
  "Frage bearbeiten",
  "Modifier la question"
 ],
 "Email address": [
  "E-Mail-Adresse",
  "Adresse e-mail"
 ],
 "Encrypted backup": [
  "Verschlüsseltes Backup",
  "Sauvegarde chiffrée"
 ],
 "Encrypted journal data": [
  "Verschlüsselte Tagebuchdaten",
  "Données du journal chiffrées"
 ],
 "End date (optional)": [
  "Enddatum (optional)",
  "Date de fin (facultative)"
 ],
 "End date must be after start date.": [
  "Das Enddatum muss nach dem Startdatum liegen.",
  "La date de fin doit suivre la date de début."
 ],
 "End-to-end encrypted": [
  "Ende-zu-Ende-verschlüsselt",
  "Chiffré de bout en bout"
 ],
 "End-to-end encrypted. Keep your password safe: it’s needed to unlock your journal.": [
  "Ende-zu-Ende-verschlüsselt. Bewahre dein Passwort gut auf. Du brauchst es, um dein Tagebuch zu öffnen.",
  "Chiffré de bout en bout. Garde ton mot de passe en lieu sûr : il permet d’ouvrir ton journal."
 ],
 "Enter a valid value.": [
  "Gib einen gültigen Wert ein.",
  "Saisis une valeur valide."
 ],
 "Exit focus": [
  "Fokusmodus beenden",
  "Quitter le mode concentration"
 ],
 "Expand": [
  "Vergrößern",
  "Agrandir"
 ],
 "Export JSON": [
  "JSON exportieren",
  "Exporter en JSON"
 ],
 "Export Markdown": [
  "Markdown exportieren",
  "Exporter en Markdown"
 ],
 "Focus mode": [
  "Fokusmodus",
  "Mode concentration"
 ],
 "Free writing": [
  "Freies Schreiben",
  "Écriture libre"
 ],
 "Future letters": [
  "Briefe an dein späteres Ich",
  "Lettres à ton futur toi"
 ],
 "Give a chapter of your life a name.": [
  "Gib einem Kapitel deines Lebens einen Namen.",
  "Donne un nom à un chapitre de ta vie."
 ],
 "Happiness": [
  "Freude",
  "Joie"
 ],
 "Hello,": [
  "Hallo,",
  "Bonjour,"
 ],
 "Hide carpet plot": [
  "Jahresraster ausblenden",
  "Masquer la grille annuelle"
 ],
 "Highlights": [
  "Auswahl",
  "Sélection"
 ],
 "Historical option labels must be preserved. Create a new tracker for changed wording.": [
  "Bezeichnungen früherer Antworten bleiben erhalten. Lege für neue Formulierungen eine neue Frage an.",
  "Les libellés historiques sont conservés. Crée une nouvelle question pour les reformuler."
 ],
 "How did you feel overall?": [
  "Wie ging es dir insgesamt?",
  "Comment t’es-tu senti·e dans l’ensemble ?"
 ],
 "How was your day?": [
  "Wie war dein Tag?",
  "Comment s’est passée ta journée ?"
 ],
 "Insights": [
  "Einblicke",
  "Éclairages"
 ],
 "Intention for tomorrow": [
  "Vorsatz für morgen",
  "Intention pour demain"
 ],
 "Invalid backup.": [
  "Ungültiges Backup.",
  "Sauvegarde non valide."
 ],
 "Journal": [
  "Tagebuch",
  "Journal"
 ],
 "Journal view": [
  "Tagebuchansicht",
  "Vue du journal"
 ],
 "Journal writing": [
  "Tagebuch schreiben",
  "Écrire dans le journal"
 ],
 "Just write": [
  "Einfach schreiben",
  "Écrire librement"
 ],
 "Keep device": [
  "Geräteversion behalten",
  "Garder la version de l’appareil"
 ],
 "Keep server": [
  "Serverversion behalten",
  "Garder la version du serveur"
 ],
 "Letter to your future self": [
  "Brief an dein späteres Ich",
  "Lettre à ton futur toi"
 ],
 "Letters to your future self": [
  "Briefe an dein späteres Ich",
  "Lettres à ton futur toi"
 ],
 "Life chapter": [
  "Lebenskapitel",
  "Chapitre de vie"
 ],
 "Life chapters": [
  "Lebenskapitel",
  "Chapitres de vie"
 ],
 "Lock / reauthenticate": [
  "Sperren / neu anmelden",
  "Verrouiller / se reconnecter"
 ],
 "Main navigation": [
  "Hauptnavigation",
  "Navigation principale"
 ],
 "Make a little space.": [
  "Nimm dir ein bisschen Raum.",
  "Fais-toi un peu de place."
 ],
 "Make it yours": [
  "Dein Still",
  "Ton espace"
 ],
 "Maximum five attachments per day.": [
  "Höchstens fünf Anhänge pro Tag.",
  "Cinq pièces jointes maximum par jour."
 ],
 "Memories": [
  "Erinnerungen",
  "Souvenirs"
 ],
 "Minutes": [
  "Minuten",
  "Minutes"
 ],
 "Monthly reflection": [
  "Monatsrückblick",
  "Bilan du mois"
 ],
 "Monthly reflection saved": [
  "Monatsrückblick gespeichert",
  "Bilan du mois enregistré"
 ],
 "Mood and everyday life": [
  "Stimmung und Alltag",
  "Humeur et quotidien"
 ],
 "More writing will reveal recurring words.": [
  "Mit mehr Einträgen zeigen sich wiederkehrende Wörter.",
  "Avec plus de textes, des mots récurrents apparaîtront."
 ],
 "Move to trash": [
  "In den Papierkorb",
  "Mettre à la corbeille"
 ],
 "Name": [
  "Name",
  "Nom"
 ],
 "New chapter": [
  "Neues Kapitel",
  "Nouveau chapitre"
 ],
 "New to Still?": [
  "Neu bei Still?",
  "Tu découvres Still ?"
 ],
 "New tracker": [
  "Neue Frage",
  "Nouvelle question"
 ],
 "Next day ›": [
  "Nächster Tag ›",
  "Jour suivant ›"
 ],
 "No answer": [
  "Keine Antwort",
  "Sans réponse"
 ],
 "No conflicts to resolve.": [
  "Keine offenen Konflikte.",
  "Aucun conflit à résoudre."
 ],
 "No earlier entries yet.": [
  "Noch keine früheren Einträge.",
  "Pas encore de pages précédentes."
 ],
 "No entry": [
  "Kein Eintrag",
  "Pas de page"
 ],
 "No pages here yet.": [
  "Hier gibt es noch keine Einträge.",
  "Il n’y a pas encore de pages ici."
 ],
 "No values yet": [
  "Noch keine Werte",
  "Pas encore de valeurs"
 ],
 "No writing yet.": [
  "Noch nichts geschrieben.",
  "Rien d’écrit pour le moment."
 ],
 "Observations": [
  "Beobachtungen",
  "Observations"
 ],
 "Observed co-occurrences, not evidence of cause.": [
  "Beobachtete Zusammenhänge zeigen keine Ursachen.",
  "Ces associations observées n’établissent pas de lien de cause à effet."
 ],
 "On this day": [
  "An diesem Tag",
  "Ce jour-là"
 ],
 "One thing to remember": [
  "Eine Sache zum Erinnern",
  "Une chose à retenir"
 ],
 "Only enabled trackers appear in the ritual. Turning one off preserves its history.": [
  "Nur aktive Fragen erscheinen im Ritual. Frühere Antworten bleiben erhalten.",
  "Seules les questions actives figurent dans le rituel. Les anciennes réponses sont conservées."
 ],
 "Open a day": [
  "Einen Tag öffnen",
  "Ouvrir une journée"
 ],
 "Open journal": [
  "Tagebuch öffnen",
  "Ouvrir le journal"
 ],
 "Open on": [
  "Öffnen am",
  "Ouvrir le"
 ],
 "Opening your journal…": [
  "Dein Tagebuch wird geöffnet …",
  "Ouverture de ton journal…"
 ],
 "Optional": [
  "Optional",
  "Facultatif"
 ],
 "Optional: asks a supported browser's on-device model to find themes from this month. No journal text is sent to Still's server or an external AI service.": [
  "Optional: Ein lokales Browsermodell sucht nach Themen dieses Monats. Deine Texte werden weder an Still noch an einen externen KI-Dienst gesendet.",
  "Facultatif : le modèle local d’un navigateur compatible repère les thèmes du mois. Aucun texte n’est envoyé au serveur Still ni à un service d’IA externe."
 ],
 "Other": [
  "Sonstiges",
  "Autre"
 ],
 "Overwhelm": [
  "Überforderung",
  "Sentiment d’être dépassé·e"
 ],
 "Password": [
  "Passwort",
  "Mot de passe"
 ],
 "Pick up where you left off.": [
  "Mach da weiter, wo du aufgehört hast.",
  "Reprends là où tu t’es arrêté·e."
 ],
 "Prefer not to say": [
  "Möchte ich nicht sagen",
  "Je préfère ne pas répondre"
 ],
 "Preferences": [
  "Einstellungen",
  "Préférences"
 ],
 "Preparing on-device reflection…": [
  "Lokaler Rückblick wird vorbereitet …",
  "Préparation du bilan sur cet appareil…"
 ],
 "Present": [
  "Heute",
  "Aujourd’hui"
 ],
 "Print / PDF": [
  "Drucken / PDF",
  "Imprimer / PDF"
 ],
 "Print / save PDF": [
  "Drucken / als PDF speichern",
  "Imprimer / enregistrer en PDF"
 ],
 "Printable journal": [
  "Druckansicht",
  "Journal imprimable"
 ],
 "Private AI reflection": [
  "Privater KI-Rückblick",
  "Bilan privé avec l’IA"
 ],
 "Private journal": [
  "Privates Tagebuch",
  "Journal privé"
 ],
 "Quiet woodland lake in morning mist": [
  "Ruhiger Waldsee im Morgennebel",
  "Lac paisible en forêt dans la brume du matin"
 ],
 "Ready to open": [
  "Kann geöffnet werden",
  "Prête à être ouverte"
 ],
 "Recent pages": [
  "Letzte Einträge",
  "Pages récentes"
 ],
 "Record both observations on the same day to explore patterns.": [
  "Halte beide Beobachtungen am selben Tag fest, um Muster zu entdecken.",
  "Consigne les deux observations le même jour pour repérer des tendances."
 ],
 "Record voice note": [
  "Sprachnotiz aufnehmen",
  "Enregistrer une note vocale"
 ],
 "Recording ended after leaving the writing page.": [
  "Aufnahme beim Verlassen der Schreibseite beendet.",
  "Enregistrement arrêté en quittant la page d’écriture."
 ],
 "Recording… maximum 20 seconds.": [
  "Aufnahme läuft … maximal 20 Sekunden.",
  "Enregistrement… 20 secondes maximum."
 ],
 "Recovered drafts": [
  "Gerettete Entwürfe",
  "Brouillons récupérés"
 ],
 "Recurring words": [
  "Wiederkehrende Wörter",
  "Mots récurrents"
 ],
 "Reflect": [
  "Nachdenken",
  "Réfléchir"
 ],
 "Reflect on the month": [
  "Monat reflektieren",
  "Faire le bilan du mois"
 ],
 "Reflect privately": [
  "Privaten Rückblick erstellen",
  "Créer un bilan privé"
 ],
 "Reflection": [
  "Gedanken",
  "Réflexion"
 ],
 "Reflections": [
  "Rückblicke",
  "Bilans"
 ],
 "Relief": [
  "Erleichterung",
  "Soulagement"
 ],
 "Reminder time": [
  "Erinnerungszeit",
  "Heure du rappel"
 ],
 "Remove": [
  "Entfernen",
  "Retirer"
 ],
 "Restore": [
  "Wiederherstellen",
  "Restaurer"
 ],
 "Restore backup": [
  "Backup wiederherstellen",
  "Restaurer une sauvegarde"
 ],
 "Restore draft": [
  "Entwurf wiederherstellen",
  "Restaurer le brouillon"
 ],
 "Restore encrypted backup": [
  "Verschlüsseltes Backup wiederherstellen",
  "Restaurer la sauvegarde chiffrée"
 ],
 "Restore missing records": [
  "Fehlende Einträge wiederherstellen",
  "Restaurer les pages manquantes"
 ],
 "Review conflicts": [
  "Konflikte prüfen",
  "Examiner les conflits"
 ],
 "Revisit reflection": [
  "Rückblick ansehen",
  "Relire le bilan"
 ],
 "Revisit today’s journal": [
  "Heutigen Eintrag ansehen",
  "Relire la page d’aujourd’hui"
 ],
 "Sadness": [
  "Traurigkeit",
  "Tristesse"
 ],
 "Save": [
  "Speichern",
  "Enregistrer"
 ],
 "Save and continue": [
  "Speichern und weiter",
  "Enregistrer et continuer"
 ],
 "Save reflection": [
  "Rückblick speichern",
  "Enregistrer le bilan"
 ],
 "Save tracker": [
  "Frage speichern",
  "Enregistrer la question"
 ],
 "Saved on device · offline": [
  "Auf dem Gerät gespeichert · offline",
  "Enregistré sur cet appareil · hors ligne"
 ],
 "Sealed until": [
  "Versiegelt bis",
  "Scellée jusqu’au"
 ],
 "Search your journal": [
  "Tagebuch durchsuchen",
  "Rechercher dans le journal"
 ],
 "Select a day": [
  "Wähle einen Tag",
  "Choisir un jour"
 ],
 "Server version": [
  "Serverversion",
  "Version du serveur"
 ],
 "Settings": [
  "Einstellungen",
  "Réglages"
 ],
 "Sign in": [
  "Anmelden",
  "Se connecter"
 ],
 "Sign out": [
  "Abmelden",
  "Se déconnecter"
 ],
 "Skip": [
  "Überspringen",
  "Passer"
 ],
 "Something gentle to keep in mind…": [
  "Ein sanfter Gedanke für morgen …",
  "Une pensée douce à garder en tête…"
 ],
 "Something went wrong": [
  "Etwas ist schiefgelaufen",
  "Une erreur s’est produite"
 ],
 "Start date": [
  "Startdatum",
  "Date de début"
 ],
 "Stop recording": [
  "Aufnahme beenden",
  "Arrêter l’enregistrement"
 ],
 "Sync conflicts": [
  "Synchronisierungskonflikte",
  "Conflits de synchronisation"
 ],
 "Sync now": [
  "Jetzt synchronisieren",
  "Synchroniser maintenant"
 ],
 "Take your time…": [
  "Lass dir Zeit …",
  "Prends ton temps…"
 ],
 "The date is a gentle seal in the interface, not a cryptographic time lock.": [
  "Das Datum versiegelt den Brief nur in der Oberfläche, nicht kryptografisch.",
  "La date scelle la lettre dans l’interface, sans verrou cryptographique."
 ],
 "This month": [
  "Dieser Monat",
  "Ce mois-ci"
 ],
 "This week": [
  "Diese Woche",
  "Cette semaine"
 ],
 "Timeline": [
  "Zeitleiste",
  "Chronologie"
 ],
 "Title": [
  "Titel",
  "Titre"
 ],
 "Today": [
  "Heute",
  "Aujourd’hui"
 ],
 "Tracker category": [
  "Fragenkategorie",
  "Catégorie de questions"
 ],
 "Tracker saved": [
  "Frage gespeichert",
  "Question enregistrée"
 ],
 "Trash": [
  "Papierkorb",
  "Corbeille"
 ],
 "Unsupported attachment": [
  "Dateiformat nicht unterstützt",
  "Pièce jointe non prise en charge"
 ],
 "Use at least two unique options.": [
  "Verwende mindestens zwei verschiedene Optionen.",
  "Utilise au moins deux options différentes."
 ],
 "Use number keys to answer.": [
  "Nutze die Zifferntasten zum Antworten.",
  "Utilise les touches numériques pour répondre."
 ],
 "View pages": [
  "Einträge ansehen",
  "Voir les pages"
 ],
 "Voice note": [
  "Sprachnotiz",
  "Note vocale"
 ],
 "Welcome back.": [
  "Schön, dass du wieder da bist.",
  "Bon retour."
 ],
 "What changed this month?": [
  "Was hat sich diesen Monat verändert?",
  "Qu’est-ce qui a changé ce mois-ci ?"
 ],
 "What changed, what mattered, and how did you feel this month?": [
  "Was hat sich verändert, was war wichtig und wie ging es dir diesen Monat?",
  "Qu’est-ce qui a changé, qu’est-ce qui a compté et comment t’es-tu senti·e ce mois-ci ?"
 ],
 "What mattered most?": [
  "Was war am wichtigsten?",
  "Qu’est-ce qui a le plus compté ?"
 ],
 "What was behind the tears? (optional)": [
  "Was steckte hinter den Tränen? (optional)",
  "Qu’y avait-il derrière les larmes ? (facultatif)"
 ],
 "What will you carry with you?": [
  "Was möchtest du mitnehmen?",
  "Qu’est-ce que tu emportes avec toi ?"
 ],
 "Whatever is on your mind.": [
  "Was dir gerade durch den Kopf geht.",
  "Tout ce qui te passe par la tête."
 ],
 "When you write or answer a question, your day will appear here.": [
  "Wenn du etwas schreibst oder eine Frage beantwortest, erscheint dein Tag hier.",
  "Quand tu écris ou réponds à une question, ta journée apparaît ici."
 ],
 "Words appearing in at least two different journal days, calculated here on your device.": [
  "Wörter aus mindestens zwei verschiedenen Tagen, hier auf deinem Gerät ermittelt.",
  "Mots présents sur au moins deux jours différents, calculés sur ton appareil."
 ],
 "Words this month": [
  "Wörter diesen Monat",
  "Mots écrits ce mois-ci"
 ],
 "Write": [
  "Schreiben",
  "Écrire"
 ],
 "Write a few pages first.": [
  "Schreib zuerst ein paar Einträge.",
  "Écris d’abord quelques pages."
 ],
 "Write a letter": [
  "Brief schreiben",
  "Écrire une lettre"
 ],
 "Write something today for the person you will become.": [
  "Schreib heute etwas an den Menschen, der du später sein wirst.",
  "Écris aujourd’hui à la personne que tu deviendras."
 ],
 "Written at your own pace": [
  "Geschrieben in deinem Tempo",
  "Écrits à ton rythme"
 ],
 "Your archive": [
  "Dein Archiv",
  "Tes archives"
 ],
 "Your day is saved. Rest well.": [
  "Dein Tag ist gespeichert. Ruh dich aus.",
  "Ta journée est enregistrée. Repose-toi bien."
 ],
 "Your encrypted offline vault is saved on this browser. Signing out locks that encrypted copy. The encrypted backup is password-protected. JSON, Markdown and printed copies are not. Only your password unlocks journal contents. The server stores ciphertext, not journal keys.": [
  "Dein verschlüsseltes Tagebuch bleibt in diesem Browser gespeichert. Beim Abmelden wird diese Kopie gesperrt. Das verschlüsselte Backup ist passwortgeschützt. JSON, Markdown und Ausdrucke sind es nicht. Nur dein Passwort entsperrt die Tagebuchinhalte. Der Server speichert verschlüsselte Daten, keine Tagebuchschlüssel.",
  "Ton journal chiffré reste dans ce navigateur. Te déconnecter verrouille cette copie. La sauvegarde chiffrée est protégée par mot de passe, contrairement aux fichiers JSON, Markdown et impressions. Seul ton mot de passe déverrouille le journal. Le serveur stocke les données chiffrées, pas les clés."
 ],
 "Your first name": [
  "Dein Vorname",
  "Ton prénom"
 ],
 "Your journal": [
  "Dein Tagebuch",
  "Ton journal"
 ],
 "Your letter": [
  "Dein Brief",
  "Ta lettre"
 ],
 "Your trash is empty.": [
  "Dein Papierkorb ist leer.",
  "Ta corbeille est vide."
 ],
 "Your value": [
  "Dein Wert",
  "Ta valeur"
 ],
 "Your year": [
  "Dein Jahr",
  "Ton année"
 ],
 "‹ Back to today": [
  "‹ Zurück zu heute",
  "‹ Retour à aujourd’hui"
 ],
 "‹ Previous": [
  "‹ Zurück",
  "‹ Précédent"
 ],
 "‹ Previous day": [
  "‹ Vortag",
  "‹ Jour précédent"
 ],
 "A thing you feel grateful for": [
  "Etwas, wofür du dankbar bist",
  "Une chose pour laquelle tu ressens de la gratitude"
 ],
 "About Still": [
  "Über Still",
  "À propos de Still"
 ],
 "All questions": [
  "Alle Fragen",
  "Toutes les questions"
 ],
 "Anything you want to remember…": [
  "Was du festhalten möchtest …",
  "Ce que tu aimerais retenir…"
 ],
 "Auto": [
  "Automatisch",
  "Automatique"
 ],
 "Browser default": [
  "Browsersprache",
  "Langue du navigateur"
 ],
 "Check-in": [
  "Tagesfragen",
  "Questions du jour"
 ],
 "Choose any that fit, then continue.": [
  "Wähle alles aus, was passt, und gehe dann weiter.",
  "Choisis tout ce qui te correspond, puis continue."
 ],
 "Choice": [
  "Einzelauswahl",
  "Choix unique"
 ],
 "Dark": [
  "Dunkel",
  "Sombre"
 ],
 "December 2026": [
  "Dezember 2026",
  "Décembre 2026"
 ],
 "Created by GPT-6.2 Sol under the supervision of Merlin Hof.": [
  "Erstellt von GPT-6.2 Sol unter der Leitung von Merlin Hof.",
  "Créé par GPT-6.2 Sol sous la supervision de Merlin Hof."
 ],
 "Duration": [
  "Dauer",
  "Durée"
 ],
 "Enable {tracker}": [
  "{tracker} aktivieren",
  "Activer « {tracker} »"
 ],
 "Gratitude": [
  "Dankbarkeit",
  "Gratitude"
 ],
 "Journal order": [
  "Tagebuchreihenfolge",
  "Ordre du journal"
 ],
 "Language": [
  "Sprache",
  "Langue"
 ],
 "Least answered": [
  "Am seltensten beantwortet",
  "Les moins répondues"
 ],
 "Light": [
  "Hell",
  "Clair"
 ],
 "Most answered": [
  "Am häufigsten beantwortet",
  "Les plus répondues"
 ],
 "Multi": [
  "Mehrfachauswahl",
  "Choix multiples"
 ],
 "Multiple selections": [
  "Mehrfachauswahl",
  "Plusieurs choix"
 ],
 "Number": [
  "Zahl",
  "Nombre"
 ],
 "Photos and voice notes": [
  "Fotos und Sprachnotizen",
  "Photos et notes vocales"
 ],
 "Question category": [
  "Fragenkategorie",
  "Catégorie de questions"
 ],
 "Recorded": [
  "Festgehalten",
  "Consigné"
 ],
 "Reflecting…": [
  "Rückblick wird erstellt …",
  "Bilan en cours…"
 ],
 "Something, however small…": [
  "Etwas, ganz gleich wie klein …",
  "Quelque chose, même tout petit…"
 ],
 "Sort charts": [
  "Diagramme sortieren",
  "Trier les graphiques"
 ],
 "Today’s ritual": [
  "Heutiges Ritual",
  "Rituel du jour"
 ],
 "Writing": [
  "Geschriebenes",
  "Textes"
 ],
 "Earlier answers": [
  "Frühere Antworten",
  "Réponses précédentes"
 ],
 "A to Z": [
  "A bis Z",
  "De A à Z"
 ],
 "· Conditional": [
  "· Mit Bedingung",
  "· Conditionnelle"
 ],
 "· Hidden plot": [
  "· Jahresraster verborgen",
  "· Grille masquée"
 ],
 "{count} answer in {year}": [
  "{count} Antwort in {year}",
  "{count} réponse en {year}"
 ],
 "{count} answers in {year}": [
  "{count} Antworten in {year}",
  "{count} réponses en {year}"
 ],
 "{count} answer": [
  "{count} Antwort",
  "{count} réponse"
 ],
 "{count} answers": [
  "{count} Antworten",
  "{count} réponses"
 ],
 "{count} word": [
  "{count} Wort",
  "{count} mot"
 ],
 "{count} words": [
  "{count} Wörter",
  "{count} mots"
 ],
 "{count} day": [
  "{count} Tag",
  "{count} jour"
 ],
 "{count} days": [
  "{count} Tage",
  "{count} jours"
 ],
 "{count} paired day": [
  "{count} gemeinsamer Tag",
  "{count} jour en commun"
 ],
 "{count} paired days": [
  "{count} gemeinsame Tage",
  "{count} jours en commun"
 ],
 "{count} journal page": [
  "{count} Tagebucheintrag",
  "{count} page du journal"
 ],
 "{count} journal pages": [
  "{count} Tagebucheinträge",
  "{count} pages du journal"
 ],
 "{current} of {total}": [
  "{current} von {total}",
  "{current} sur {total}"
 ],
 "Hello, {name}.": [
  "Hallo, {name}.",
  "Bonjour, {name}."
 ],
 "Tears:": [
  "Tränen:",
  "Larmes :"
 ],
 "Cannot open device storage": [
  "Gerätespeicher lässt sich nicht öffnen.",
  "Impossible d’ouvrir le stockage local."
 ],
 "Device storage failed — keep this tab open": [
  "Speichern fehlgeschlagen. Lass diesen Tab geöffnet.",
  "Échec de l’enregistrement local. Laisse cet onglet ouvert."
 ],
 "The saved journal could not be unlocked. Its local copy has not been overwritten.": [
  "Das gespeicherte Tagebuch ließ sich nicht öffnen. Die lokale Kopie wurde nicht überschrieben.",
  "Impossible d’ouvrir le journal enregistré. La copie locale n’a pas été écrasée."
 ],
 "The server account has changed. Local records are preserved; restore the original server before continuing.": [
  "Das Serverkonto hat sich geändert. Lokale Daten bleiben erhalten; stelle das ursprüngliche Serverkonto wieder her, bevor du fortfährst.",
  "Le compte serveur a changé. Les données locales sont conservées ; restaure le compte serveur d’origine avant de continuer."
 ],
 "Still is already open for this account in another tab. Lock that tab first.": [
  "Still ist für dieses Konto bereits in einem anderen Tab geöffnet. Sperre zuerst dort das Tagebuch.",
  "Still est déjà ouvert pour ce compte dans un autre onglet. Verrouille d’abord le journal dans cet onglet."
 ],
 "This browser cannot safely lock the local journal. Use a current Safari, Edge, or Firefox.": [
  "Dieser Browser kann das lokale Tagebuch nicht zuverlässig sperren. Nutze eine aktuelle Version von Safari, Edge oder Firefox.",
  "Ce navigateur ne permet pas de protéger le journal local. Utilise une version récente de Safari, Edge ou Firefox."
 ],
 "Use a password of 12–256 characters.": [
  "Verwende ein Passwort mit 12 bis 256 Zeichen.",
  "Utilise un mot de passe de 12 à 256 caractères."
 ],
 "Incorrect email or password.": [
  "E-Mail-Adresse oder Passwort ist falsch.",
  "Adresse e-mail ou mot de passe incorrect."
 ],
 "An account already exists. Sign in instead.": [
  "Dieses Konto existiert schon. Melde dich stattdessen an.",
  "Ce compte existe déjà. Connecte-toi plutôt."
 ],
 "Too many attempts. Try again in ten minutes.": [
  "Zu viele Versuche. Versuche es in zehn Minuten erneut.",
  "Trop de tentatives. Réessaie dans dix minutes."
 ],
 "Offline": [
  "Offline",
  "Hors ligne"
 ],
 "Server unavailable": [
  "Server nicht erreichbar",
  "Serveur indisponible"
 ],
 "Sign in to continue.": [
  "Melde dich an, um fortzufahren.",
  "Connecte-toi pour continuer."
 ],
 "Saving on device…": [
  "Wird auf dem Gerät gespeichert …",
  "Enregistrement sur cet appareil…"
 ],
 "Saved on device · syncing": [
  "Auf dem Gerät gespeichert · Synchronisierung läuft",
  "Enregistré sur cet appareil · synchronisation"
 ],
 "Synced privately": [
  "Verschlüsselt synchronisiert",
  "Synchronisé de façon chiffrée"
 ],
 "Review sync conflicts": [
  "Synchronisierungskonflikte prüfen",
  "Examiner les conflits de synchronisation"
 ],
 "Session expired · sign in again": [
  "Sitzung abgelaufen · erneut anmelden",
  "Session expirée · reconnecte-toi"
 ],
 "Sync error · local draft kept": [
  "Synchronisierung fehlgeschlagen · lokaler Entwurf erhalten",
  "Erreur de synchronisation · brouillon local conservé"
 ],
 "The journal is locked.": [
  "Das Tagebuch ist gesperrt.",
  "Le journal est verrouillé."
 ],
 "Resolve the sync conflict first.": [
  "Löse zuerst den Synchronisierungskonflikt.",
  "Résous d’abord le conflit de synchronisation."
 ],
 "Unsynced changes remain. Reconnect and resolve conflicts before signing out.": [
  "Es gibt nicht synchronisierte Änderungen. Stelle die Verbindung wieder her und löse Konflikte vor dem Abmelden.",
  "Des changements ne sont pas synchronisés. Rétablis la connexion et résous les conflits avant de te déconnecter."
 ],
 "This backup belongs to a different account.": [
  "Dieses Backup gehört zu einem anderen Konto.",
  "Cette sauvegarde appartient à un autre compte."
 ],
 "Recovery draft not found.": [
  "Geretteter Entwurf nicht gefunden.",
  "Brouillon récupéré introuvable."
 ],
 "A day counts when you write or record an observation. Heights show counts, not a goal.": [
  "Ein Tag zählt, wenn du schreibst oder eine Beobachtung festhältst. Die Höhe zeigt die Anzahl, kein Ziel.",
  "Un jour compte si tu écris ou notes une observation. La hauteur représente un nombre, pas un objectif."
 ],
 "A weekly rhythm": [
  "Ein Wochenrhythmus",
  "Un rythme hebdomadaire"
 ],
 "As you note how you feel, each day will find its place here.": [
  "Wenn du deine Stimmung festhältst, findet jeder Tag hier seinen Platz.",
  "Quand tu notes ton humeur, chaque jour trouve sa place ici."
 ],
 "Average": [
  "Durchschnitt",
  "Moyenne"
 ],
 "Blank days have no mood recorded.": [
  "An leeren Tagen wurde keine Stimmung erfasst.",
  "Les jours vides n’ont pas d’humeur enregistrée."
 ],
 "Day by day": [
  "Tag für Tag",
  "Jour après jour"
 ],
 "Measured in your own terms": [
  "In deinen eigenen Maßstäben",
  "Selon tes propres repères"
 ],
 "Minimum": [
  "Minimum",
  "Minimum"
 ],
 "Maximum": [
  "Maximum",
  "Maximum"
 ],
 "Month beside month": [
  "Monat neben Monat",
  "D’un mois à l’autre"
 ],
 "Mood": [
  "Stimmung",
  "Humeur"
 ],
 "Mood distribution": [
  "Verteilung der Stimmung",
  "Répartition de l’humeur"
 ],
 "No answers": [
  "Keine Antworten",
  "Aucune réponse"
 ],
 "Numeric observations": [
  "Zahlenbasierte Beobachtungen",
  "Observations chiffrées"
 ],
 "Only days with a value count. The dot shows the average, not a goal.": [
  "Nur Tage mit einem Wert zählen. Der Punkt zeigt den Durchschnitt, kein Ziel.",
  "Seuls les jours avec une valeur comptent. Le point représente la moyenne, pas un objectif."
 ],
 "Record a mood to start seeing how answers vary from month to month.": [
  "Halte deine Stimmung fest, um die Antworten Monat für Monat zu vergleichen.",
  "Note ton humeur pour voir comment les réponses varient d’un mois à l’autre."
 ],
 "Recorded without writing": [
  "Ohne Text festgehalten",
  "Consigné sans texte"
 ],
 "Shares are calculated from answered days only. A single answer can make a large difference.": [
  "Anteile beziehen sich nur auf beantwortete Tage. Eine einzelne Antwort kann viel verändern.",
  "Les proportions ne concernent que les jours renseignés. Une seule réponse peut faire une grande différence."
 ],
 "Six months of pages": [
  "Sechs Monate im Tagebuch",
  "Six mois de journal"
 ],
 "The shape of the month": [
  "Der Monat im Überblick",
  "Le mois en un clin d’œil"
 ],
 "These entries use former mood labels. They’re preserved in the monthly comparison below.": [
  "Diese Einträge verwenden frühere Stimmungsbezeichnungen. Im Monatsvergleich unten bleiben sie sichtbar.",
  "Ces pages utilisent d’anciens libellés d’humeur. Ils restent visibles dans la comparaison ci-dessous."
 ],
 "Visual reflections": [
  "Rückblicke in Bildern",
  "Bilans en images"
 ],
 "With writing": [
  "Mit Text",
  "Avec texte"
 ],
 "Written pages are part of your recorded days; a quiet month is not a missed target.": [
  "Deine Texte sind Teil der festgehaltenen Tage. Ein stiller Monat ist kein verfehltes Ziel.",
  "Tes écrits font partie des jours consignés. Un mois paisible n’est pas un objectif manqué."
 ],
 "· Unanswered days break the line": [
  "· Unbeantwortete Tage unterbrechen die Linie",
  "· Les jours sans réponse interrompent la courbe"
 ],
 "answers": [
  "Antworten",
  "réponses"
 ],
 "days recorded,": [
  "erfasste Tage,",
  "jours consignés,"
 ],
 "elapsed days logged": [
  "vergangene Tage erfasst",
  "jours écoulés consignés"
 ],
 "with writing": [
  "mit Text",
  "avec texte"
 ],
 "mood": [
  "Stimmung",
  "humeur"
 ],
 "of": [
  "von",
  "sur"
 ],
 "Still — a quiet place for your life": [
  "Still – ein ruhiger Ort für dein Leben",
  "Still – un espace paisible pour ta vie"
 ],
 "What helped you feel grounded today?": [
  "Was hat dir heute Halt gegeben?",
  "Qu’est-ce qui t’a aidé·e à rester ancré·e aujourd’hui ?"
 ],
 "What beautiful thing did you notice?": [
  "Was Schönes ist dir aufgefallen?",
  "Quelle belle chose as-tu remarquée ?"
 ],
 "When did you feel most like yourself?": [
  "Wann hast du dich am meisten wie du selbst gefühlt?",
  "Quand t’es-tu senti·e le plus toi-même ?"
 ],
 "What felt particularly heavy today?": [
  "Was hat sich heute besonders schwer angefühlt?",
  "Qu’est-ce qui t’a semblé particulièrement lourd aujourd’hui ?"
 ],
 "When did you feel most connected to someone?": [
  "Wann hast du dich jemandem besonders verbunden gefühlt?",
  "Quand t’es-tu senti·e le plus proche de quelqu’un ?"
 ],
 "What did you need but not receive?": [
  "Was hättest du gebraucht, aber nicht bekommen?",
  "De quoi avais-tu besoin sans l’avoir reçu ?"
 ],
 "How much of today actually belonged to you?": [
  "Wie viel von diesem Tag hat wirklich dir gehört?",
  "Quelle part de cette journée t’a vraiment appartenu ?"
 ],
 "What little moment would you like to experience again?": [
  "Welchen kleinen Moment würdest du gern noch einmal erleben?",
  "Quel petit moment aimerais-tu revivre ?"
 ],
 "Did you live in accordance with your values today?": [
  "Hast du heute nach deinen Werten gelebt?",
  "As-tu vécu en accord avec tes valeurs aujourd’hui ?"
 ],
 "What would otherwise be forgotten about today?": [
  "Was von heute würde sonst in Vergessenheit geraten?",
  "Qu’est-ce qui tomberait autrement dans l’oubli ?"
 ],
 "What gave you peace today?": [
  "Was hat dir heute Ruhe geschenkt?",
  "Qu’est-ce qui t’a apporté de la paix aujourd’hui ?"
 ],
 "Is there something you wish you had said?": [
  "Gibt es etwas, das du gern gesagt hättest?",
  "Y a-t-il quelque chose que tu aurais aimé dire ?"
 ],
 "What are you grateful for, without forcing an answer?": [
  "Wofür bist du dankbar, ohne eine Antwort erzwingen zu müssen?",
  "Pour quoi ressens-tu de la gratitude, sans chercher à forcer une réponse ?"
 ],
 "What surprised you today?": [
  "Was hat dich heute überrascht?",
  "Qu’est-ce qui t’a surpris·e aujourd’hui ?"
 ],
 "What would you tell your earlier self about today?": [
  "Was würdest du deinem früheren Ich über heute erzählen?",
  "Que raconterais-tu de cette journée à ton ancien toi ?"
 ],
 "{count} mood entry": [
  "{count} Stimmungseintrag",
  "{count} humeur notée"
 ],
 "{count} mood entries": [
  "{count} Stimmungseinträge",
  "{count} humeurs notées"
 ],
 "{label}: {count} of {total} elapsed days logged": [
  "{label}: {count} von {total} vergangenen Tagen erfasst",
  "{label} : {count} jours consignés sur {total} jours écoulés"
 ],
 "{month}: {count} days recorded, {written} with writing": [
  "{month}: {count} Tage festgehalten, davon {written} mit Text",
  "{month} : {count} jours consignés, dont {written} avec texte"
 ],
 "{count} of {total} answers": [
  "{count} von {total} Antworten",
  "{count} réponses sur {total}"
 ],
 "Minimum {low}, maximum {high}": [
  "Minimum {low}, Maximum {high}",
  "Minimum {low}, maximum {high}"
 ],
 "A day to return to": [
  "Ein Tag zum Wiederentdecken",
  "Un jour à redécouvrir"
 ],
 "Personal": [
  "Persönlich",
  "Personnel"
 ],
 "No entries to restore.": [
  "Keine Einträge zum Wiederherstellen.",
  "Aucune page à restaurer."
 ],
 "Start a new entry": [
  "Neuen Eintrag beginnen",
  "Commencer une nouvelle page"
 ]
};
Object.assign(messages,{
 "Restore {count} missing records. Existing records will not be overwritten.":["{count} fehlende Einträge wiederherstellen. Bestehende Einträge werden nicht überschrieben.","Restaurer {count} pages manquantes. Les pages existantes ne seront pas écrasées."],
 "Restore one missing record. Existing records will not be overwritten.":["Einen fehlenden Eintrag wiederherstellen. Bestehende Einträge werden nicht überschrieben.","Restaurer une page manquante. Les pages existantes ne seront pas écrasées."],
 "Registration is closed.":["Die Registrierung ist geschlossen.","Les inscriptions sont fermées."],
 "Opening…":["Wird geöffnet …","Ouverture…"],
 "Any answer":["Beliebige Antwort","N’importe quelle réponse"],
 "No chapters yet.":["Noch keine Kapitel.","Pas encore de chapitres."]
});
const preferenceKey='still-language-v1';
const supported = new Set(['en','de','fr']);
let preference='auto';
try {
 const saved=globalThis.localStorage?.getItem(preferenceKey);
 if(supported.has(saved))preference=saved;
}catch{}
export function resolveLanguage(choice='auto', langs=globalThis.navigator?.languages || [globalThis.navigator?.language]){
 if(supported.has(choice))return choice;
 for(const tag of langs){
  const base=String(tag??'').toLowerCase().split('-')[0];
  if(supported.has(base))return base;
 }
 return 'en';
}
export const languagePreference=()=>preference;
export const locale=()=>resolveLanguage(preference);
export const language=locale;
export function setLanguage(choice,{persist=true}={}){
 preference=supported.has(choice)?choice:'auto';
 if(globalThis.document){
  document.documentElement.lang=locale();
  document.title=t('Still — a quiet place for your life');
 }
 if(persist)try{globalThis.localStorage?.setItem(preferenceKey,preference)}catch{}
 return locale();
}
export function t(message,parameters){
 if(typeof message!=='string') return message??'';
 const index={'de':0,'fr':1}[locale()];
 const text=Object.hasOwn(messages,message)?messages[message][index]??message:message;
 return parameters?text.replace(/\{(\w+)\}/g, (token,key)=>Object.hasOwn(parameters,key)?String(parameters[key]):token):text;
}
export function quantity(count, singular, plural) {
 const category=new Intl.PluralRules(locale()).select(count);
 return t(category==='one'&&count!==0?singular:plural,{count:new Intl.NumberFormat(locale()).format(count)})
}

