import { createRoot } from "react-dom/client";
import { Fingerprint, X } from "lucide-react";

// Keep the trigger as the animation origin, even near a viewport edge.
export function confirmAction(message: string, action: string) {
  const anchor = document.activeElement?.getBoundingClientRect();
  const dialog = document.createElement("dialog");
  dialog.className = "fixed inset-auto m-0 w-96 max-w-[94vw] rounded-(--popup-radius) border bg-popover p-4 text-popover-foreground shadow-(--popup-shadow) backdrop:bg-foreground/10";
  dialog.setAttribute("aria-labelledby", "confirm-title");
  dialog.setAttribute("aria-describedby", "confirm-message");
  document.body.append(dialog);
  const root = createRoot(dialog);
  return new Promise<boolean>(resolve => {
    const dismiss = () => dialog.close();
    const place = () => {
      const x = anchor && anchor.width < innerWidth ? anchor.left + anchor.width / 2 : innerWidth / 2;
      const y = anchor && anchor.height < innerHeight ? anchor.bottom : (innerHeight + dialog.offsetHeight) / 2;
      const left = Math.max(0, Math.min(innerWidth - dialog.offsetWidth, x - dialog.offsetWidth / 2));
      const top = Math.max(0, Math.min(innerHeight, y) - dialog.offsetHeight);
      dialog.style.left = left + "px";
      dialog.style.top = top + "px";
      dialog.style.transformOrigin = (x - left) + "px bottom";
    };
    dialog.onclose = () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("hashchange", dismiss);
      window.removeEventListener("familybizness:profile-locked", dismiss);
      root.unmount();
      dialog.remove();
      resolve(dialog.returnValue === "confirm");
    };
    window.addEventListener("resize", place);
    window.addEventListener("hashchange", dismiss);
    window.addEventListener("familybizness:profile-locked", dismiss);
    dialog.onclick = event => { if (event.target === dialog) dismiss(); };
    root.render(<div ref={node => {
      if (!node) return;
      dialog.showModal();
      place();
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        dialog.animate([{ opacity: 0, transform: "scale(.65,.3)" }, { opacity: 1, transform: "scale(1)" }],
          { duration: 230, easing: "cubic-bezier(.2,.85,.25,1)" });
      }
    }}>
      <div className="flex items-center gap-2">
        <Fingerprint className="text-primary" aria-hidden/>
        <h2 className="flex-1 font-semibold" id="confirm-title">Confirm</h2>
        <button aria-label="Close" onClick={dismiss}><X size={18}/></button>
      </div>
      <p className="my-4 text-sm [overflow-wrap:anywhere]" id="confirm-message">{message}</p>
      <div className="grid grid-cols-2 gap-2 text-sm font-medium">
        <button className="rounded-full bg-muted p-2 hover:bg-accent" onClick={dismiss}>Cancel</button>
        <button className="rounded-full bg-primary p-2 text-primary-foreground hover:opacity-90" onClick={() => dialog.close("confirm")}>{action}</button>
      </div>
    </div>);
  });
}
