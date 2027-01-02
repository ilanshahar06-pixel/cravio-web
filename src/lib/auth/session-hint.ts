/**
 * Runs in <head> before paint: marks <html data-session="in"> when this browser holds a sign-in, so
 * a page can leave room for signed-in parts (the advisory's side list) before the account loads.
 * Only a layout hint: it reads no token and grants nothing.
 */
export const SESSION_INIT_SCRIPT = `(function(){try{for(var i=0;i<localStorage.length;i++)if(/^sb-.+-auth-token$/.test(localStorage.key(i)||"")){document.documentElement.setAttribute("data-session","in");return;}}catch(e){}})();`;
