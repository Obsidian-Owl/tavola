// A seeded bad file. Lint MUST report each statement below; sink-lint.test.ts checks that.
export function writeSinks(
  element: Element,
  frame: HTMLIFrameElement,
  html: string,
  attr: Attr,
): void {
  element.innerHTML = html;
  element.outerHTML = html;
  element.insertAdjacentHTML("beforeend", html);
  element.setAttribute("srcdoc", html);
  element.setAttributeNS(null, "srcdoc", html);
  element.setAttributeNode(attr);
  element.setAttributeNodeNS(attr);
  element.setHTMLUnsafe(html);
  frame.srcdoc = html;
  Reflect.set(frame, "srcdoc", html);
  Object.assign(element, { innerHTML: html });
  document.write(html);
  document.writeln(html);
  document.execCommand("insertHTML", false, html);
  new DOMParser().parseFromString(html, "text/html");
  Document.parseHTMLUnsafe(html);
  document.createRange().createContextualFragment(html);
}
