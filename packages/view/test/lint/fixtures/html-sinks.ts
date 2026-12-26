// A seeded bad file. Lint MUST report each line below; sink-lint.test.ts checks that.
export function writeSinks(element: Element, frame: HTMLIFrameElement, html: string): void {
  element.innerHTML = html;
  element.outerHTML = html;
  element.insertAdjacentHTML("beforeend", html);
  element.setAttribute("srcdoc", html);
  frame.srcdoc = html;
  Reflect.set(frame, "srcdoc", html);
  document.write(html);
  new DOMParser().parseFromString(html, "text/html");
  document.createRange().createContextualFragment(html);
}
