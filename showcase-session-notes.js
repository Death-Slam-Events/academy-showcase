(() => {
  const key = "academy-showcase-v1:sessionNotes";
  const form = document.querySelector("#coaching-notes-form");
  const text = document.querySelector("#session-note-text");
  const board = document.querySelector("#session-note-board");
  const input = document.querySelector("#session-note-input");
  const link = document.querySelector("#session-board-input");
  const status = document.querySelector("#session-note-status");
  const initial = { notes: (text || input).textContent.trim(), board: "" };
  let current = initial;

  function validBoard(value) {
    try { return new URL(value).protocol === "https:"; }
    catch { return false; }
  }

  function render() {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      current = saved && typeof saved.notes === "string" && typeof saved.board === "string" ? saved : initial;
    } catch {}
    if (form) {
      input.value = current.notes;
      link.value = current.board;
    } else {
      text.textContent = current.notes;
      text.hidden = !current.notes;
      board.hidden = !validBoard(current.board);
      if (board.hidden) board.removeAttribute("href");
      else board.href = current.board;
      const empty = text.hidden && board.hidden;
      document.querySelector("#completed-session-note").hidden = empty;
      document.querySelector("#session-notes-empty").hidden = !empty;
    }
  }

  form?.addEventListener("submit", event => {
    event.preventDefault();
    const note = { notes: input.value.trim(), board: link.value.trim() };
    const empty = !note.notes && !note.board;
    if (empty && !current.notes && !current.board) {
      status.textContent = "Add session notes or a board link.";
      input.focus();
      return;
    }
    if (note.board && !validBoard(note.board)) {
      status.textContent = "Enter an HTTPS link for the board.";
      link.focus();
      return;
    }
    try {
      localStorage.setItem(key, JSON.stringify(note));
      current = note;
      status.textContent = empty ? "Session notes removed from the student’s profile." : "Session notes saved to the student’s profile.";
    } catch {
      status.textContent = "Browser storage is unavailable. Allow site storage to save these sample notes.";
    }
  });
  window.addEventListener("storage", event => {
    if (!form && (event.key === key || event.key === null)) render();
  });
  window.addEventListener("pageshow", render);
  render();
})();
