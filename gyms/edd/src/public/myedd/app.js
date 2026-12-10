"use strict";
(() => {
  // ../../node_modules/.pnpm/@lwc+synthetic-shadow@9.7.1/node_modules/@lwc/synthetic-shadow/dist/index.js
  if (!globalThis.lwcRuntimeFlags) {
    Object.defineProperty(globalThis, "lwcRuntimeFlags", { value: /* @__PURE__ */ Object.create(null) });
  }
  if (!lwcRuntimeFlags.DISABLE_SYNTHETIC_SHADOW) {
    let invariant2 = function(value, msg) {
      if (!value) {
        throw new Error(`Invariant Violation: ${msg}`);
      }
    }, isTrue$12 = function(value, msg) {
      if (!value) {
        throw new Error(`Assert Violation: ${msg}`);
      }
    }, isFalse$12 = function(value, msg) {
      if (value) {
        throw new Error(`Assert Violation: ${msg}`);
      }
    }, fail2 = function(msg) {
      throw new Error(msg);
    }, isUndefined2 = function(obj) {
      return obj === void 0;
    }, isNull2 = function(obj) {
      return obj === null;
    }, isTrue2 = function(obj) {
      return obj === true;
    }, isFalse2 = function(obj) {
      return obj === false;
    }, isFunction2 = function(obj) {
      return typeof obj === "function";
    }, isObject2 = function(obj) {
      return typeof obj === "object";
    }, toString2 = function(obj) {
      if (obj?.toString) {
        if (isArray2(obj)) {
          return ArrayJoin2.call(ArrayMap2.call(obj, toString2), ",");
        }
        return obj.toString();
      } else if (typeof obj === "object") {
        return OtS2.call(obj);
      } else {
        return String(obj);
      }
    }, fastDefineProperty = function(node, propName, config) {
      const shadowedNode = node;
      if (false) {
        defineProperty2(shadowedNode, propName, config);
      } else {
        const { value } = config;
        shadowedNode[propName] = value;
      }
    }, setNodeOwnerKey = function(node, value) {
      fastDefineProperty(node, HostElementKey, { value, configurable: true });
    }, setNodeKey = function(node, value) {
      fastDefineProperty(node, ShadowedNodeKey, { value });
    }, getNodeOwnerKey = function(node) {
      return node[HostElementKey];
    }, getNodeNearestOwnerKey = function(node) {
      let host = node;
      let hostKey;
      while (!isNull2(host)) {
        hostKey = getNodeOwnerKey(host);
        if (!isUndefined2(hostKey)) {
          return hostKey;
        }
        host = parentNodeGetter.call(host);
        if (!isNull2(host) && isSyntheticSlotElement(host)) {
          return void 0;
        }
      }
    }, getNodeKey = function(node) {
      return node[ShadowedNodeKey];
    }, isNodeShadowed = function(node) {
      return !isUndefined2(getNodeOwnerKey(node));
    }, foldSlotElement = function(slot) {
      let parent = parentElementGetter.call(slot);
      while (!isNull2(parent) && isSlotElement(parent)) {
        slot = parent;
        parent = parentElementGetter.call(slot);
      }
      return slot;
    }, isNodeSlotted = function(host, node) {
      if (false) {
        if (!(host instanceof HTMLElement)) {
          console.error(`isNodeSlotted() should be called with a host as the first argument`);
        }
        if (!(node instanceof _Node)) {
          console.error(`isNodeSlotted() should be called with a node as the second argument`);
        }
        if (!(compareDocumentPosition.call(node, host) & DOCUMENT_POSITION_CONTAINS)) {
          console.error(`isNodeSlotted() should never be called with a node that is not a child node of the given host`);
        }
      }
      const hostKey = getNodeKey(host);
      let currentElement = node instanceof Element ? node : parentElementGetter.call(node);
      while (!isNull2(currentElement) && currentElement !== host) {
        const elmOwnerKey = getNodeNearestOwnerKey(currentElement);
        const parent = parentElementGetter.call(currentElement);
        if (elmOwnerKey === hostKey) {
          return isSlotElement(currentElement);
        } else if (parent === host) {
          return false;
        } else if (!isNull2(parent) && getNodeNearestOwnerKey(parent) !== elmOwnerKey) {
          if (isSlotElement(parent)) {
            currentElement = getNodeOwner(foldSlotElement(parent));
            if (!isNull2(currentElement)) {
              if (currentElement === host) {
                return true;
              } else if (getNodeNearestOwnerKey(currentElement) === hostKey) {
                return true;
              }
            }
          } else {
            return false;
          }
        } else {
          currentElement = parent;
        }
      }
      return false;
    }, getNodeOwner = function(node) {
      if (!(node instanceof _Node)) {
        return null;
      }
      const ownerKey = getNodeNearestOwnerKey(node);
      if (isUndefined2(ownerKey)) {
        return null;
      }
      let nodeOwner = node;
      while (!isNull2(nodeOwner) && getNodeKey(nodeOwner) !== ownerKey) {
        nodeOwner = parentNodeGetter.call(nodeOwner);
      }
      if (isNull2(nodeOwner)) {
        return null;
      }
      return nodeOwner;
    }, isSyntheticSlotElement = function(node) {
      return isSlotElement(node) && isNodeShadowed(node);
    }, isSlotElement = function(node) {
      return node instanceof HTMLSlotElement;
    }, isNodeOwnedBy = function(owner, node) {
      if (false) {
        if (!(owner instanceof HTMLElement)) {
          console.error(`isNodeOwnedBy() should be called with an element as the first argument`);
        }
        if (!(node instanceof _Node)) {
          console.error(`isNodeOwnedBy() should be called with a node as the second argument`);
        }
        if (!(compareDocumentPosition.call(node, owner) & DOCUMENT_POSITION_CONTAINS)) {
          console.error(`isNodeOwnedBy() should never be called with a node that is not a child node of of the given owner`);
        }
      }
      const ownerKey = getNodeNearestOwnerKey(node);
      if (isUndefined2(ownerKey)) {
        const host = parentNodeGetter.call(node);
        if (!isNull2(host) && isSyntheticSlotElement(host)) {
          return false;
        }
        return true;
      }
      return getNodeKey(owner) === ownerKey;
    }, shadowRootChildNodes = function(root) {
      const elm = getHost(root);
      return getAllMatches(elm, arrayFromCollection(childNodesGetter.call(elm)));
    }, getAllSlottedMatches = function(host, nodeList) {
      const filteredAndPatched = [];
      for (let i2 = 0, len = nodeList.length; i2 < len; i2 += 1) {
        const node = nodeList[i2];
        if (!isNodeOwnedBy(host, node) && isNodeSlotted(host, node)) {
          ArrayPush2.call(filteredAndPatched, node);
        }
      }
      return filteredAndPatched;
    }, getFirstSlottedMatch = function(host, nodeList) {
      for (let i2 = 0, len = nodeList.length; i2 < len; i2 += 1) {
        const node = nodeList[i2];
        if (!isNodeOwnedBy(host, node) && isNodeSlotted(host, node)) {
          return node;
        }
      }
      return null;
    }, getAllMatches = function(owner, nodeList) {
      const filteredAndPatched = [];
      for (let i2 = 0, len = nodeList.length; i2 < len; i2 += 1) {
        const node = nodeList[i2];
        const isOwned = isNodeOwnedBy(owner, node);
        if (isOwned) {
          ArrayPush2.call(filteredAndPatched, node);
        }
      }
      return filteredAndPatched;
    }, getFirstMatch = function(owner, nodeList) {
      for (let i2 = 0, len = nodeList.length; i2 < len; i2 += 1) {
        if (isNodeOwnedBy(owner, nodeList[i2])) {
          return nodeList[i2];
        }
      }
      return null;
    }, shadowRootQuerySelector = function(root, selector) {
      const elm = getHost(root);
      const nodeList = arrayFromCollection(querySelectorAll$1.call(elm, selector));
      return getFirstMatch(elm, nodeList);
    }, shadowRootQuerySelectorAll = function(root, selector) {
      const elm = getHost(root);
      const nodeList = querySelectorAll$1.call(elm, selector);
      return getAllMatches(elm, arrayFromCollection(nodeList));
    }, getFilteredChildNodes = function(node) {
      if (!isSyntheticShadowHost(node) && !isSlotElement(node)) {
        const children = childNodesGetter.call(node);
        return arrayFromCollection(children);
      }
      if (isSyntheticShadowHost(node)) {
        const slots = arrayFromCollection(querySelectorAll$1.call(node, "slot"));
        const resolver = getShadowRootResolver(getShadowRoot(node));
        return ArrayReduce.call(
          slots,
          // @ts-expect-error Array#reduce has a generic that gets lost in our retyped ArrayReduce
          (seed, slot) => {
            if (resolver === getShadowRootResolver(slot)) {
              ArrayPush2.apply(seed, getFilteredSlotAssignedNodes(slot));
            }
            return seed;
          },
          []
        );
      } else {
        const children = arrayFromCollection(childNodesGetter.call(node));
        const resolver = getShadowRootResolver(node);
        return ArrayFilter2.call(children, (child) => resolver === getShadowRootResolver(child));
      }
    }, getFilteredSlotAssignedNodes = function(slot) {
      const owner = getNodeOwner(slot);
      if (isNull2(owner)) {
        return [];
      }
      const childNodes = arrayFromCollection(childNodesGetter.call(slot));
      return ArrayFilter2.call(childNodes, (child) => !isNodeShadowed(child) || !isNodeOwnedBy(owner, child));
    }, getInnerHTML = function(node) {
      let s2 = "";
      const childNodes = getFilteredChildNodes(node);
      for (let i2 = 0, len = childNodes.length; i2 < len; i2 += 1) {
        s2 += getOuterHTML(childNodes[i2]);
      }
      return s2;
    }, escapeReplace = function(c2) {
      switch (c2) {
        case "&":
          return "&amp;";
        case "<":
          return "&lt;";
        case ">":
          return "&gt;";
        case '"':
          return "&quot;";
        case "\xA0":
          return "&nbsp;";
        default:
          return "";
      }
    }, escapeAttr = function(s2) {
      return replace.call(s2, escapeAttrRegExp, escapeReplace);
    }, escapeData = function(s2) {
      return replace.call(s2, escapeDataRegExp, escapeReplace);
    }, getOuterHTML = function(node) {
      switch (node.nodeType) {
        case ELEMENT_NODE: {
          const { attributes: attrs } = node;
          const tagName = tagNameGetter.call(node);
          let s2 = "<" + toLowerCase.call(tagName);
          for (let i2 = 0, attr; attr = attrs[i2]; i2++) {
            s2 += " " + attr.name + '="' + escapeAttr(attr.value) + '"';
          }
          s2 += ">";
          if (voidElements.has(tagName)) {
            return s2;
          }
          return s2 + getInnerHTML(node) + "</" + toLowerCase.call(tagName) + ">";
        }
        case TEXT_NODE: {
          const { data, parentNode } = node;
          if (parentNode instanceof Element && plaintextParents.has(tagNameGetter.call(parentNode))) {
            return data;
          }
          return escapeData(data);
        }
        case CDATA_SECTION_NODE: {
          return `<!CDATA[[${node.data}]]>`;
        }
        case PROCESSING_INSTRUCTION_NODE: {
          return `<?${node.target} ${node.data}?>`;
        }
        case COMMENT_NODE: {
          return `<!--${node.data}-->`;
        }
        default: {
          return "";
        }
      }
    }, getTextContent = function(node) {
      switch (node.nodeType) {
        case ELEMENT_NODE: {
          const childNodes = getFilteredChildNodes(node);
          let content = "";
          for (let i2 = 0, len = childNodes.length; i2 < len; i2 += 1) {
            const currentNode = childNodes[i2];
            if (currentNode.nodeType !== COMMENT_NODE) {
              content += getTextContent(currentNode);
            }
          }
          return content;
        }
        default:
          return node.nodeValue;
      }
    }, StaticNodeList = function() {
      throw new TypeError("Illegal constructor");
    }, createStaticNodeList = function(items) {
      const nodeList = create2(StaticNodeList.prototype);
      Items$1.set(nodeList, items);
      forEach2.call(items, (item, index) => {
        defineProperty2(nodeList, index, {
          value: item,
          enumerable: true,
          configurable: true
        });
      });
      return nodeList;
    }, getAllRootNodes = function(node) {
      const rootNodes = [];
      let currentRootNode = node.getRootNode();
      while (!isUndefined2(currentRootNode)) {
        rootNodes.push(currentRootNode);
        currentRootNode = currentRootNode.host?.getRootNode();
      }
      return rootNodes;
    }, fauxElementsFromPoint = function(context, doc, left, top) {
      const elements = elementsFromPoint.call(doc, left, top);
      const result = [];
      const rootNodes = getAllRootNodes(context);
      if (!isNull2(elements)) {
        for (let i2 = 0; i2 < elements.length; i2++) {
          const element = elements[i2];
          if (isSyntheticSlotElement(element)) {
            continue;
          }
          const elementRootNode = element.getRootNode();
          if (ArrayIndexOf2.call(rootNodes, elementRootNode) !== -1) {
            ArrayPush2.call(result, element);
            continue;
          }
          const ancestorHost = findAncestorHostInImmediateShadowRoot(elementRootNode, rootNodes[0]);
          if (!isUndefined2(ancestorHost) && ArrayIndexOf2.call(elements, ancestorHost) === -1 && ArrayIndexOf2.call(result, ancestorHost) === -1) {
            ArrayPush2.call(result, ancestorHost);
          }
        }
      }
      return result;
    }, StaticHTMLCollection = function() {
      throw new TypeError("Illegal constructor");
    }, createStaticHTMLCollection = function(items) {
      const collection = create2(StaticHTMLCollection.prototype);
      Items.set(collection, items);
      forEach2.call(items, (item, index) => {
        defineProperty2(collection, index, {
          value: item,
          enumerable: true,
          configurable: true
        });
      });
      return collection;
    }, hasMountedChildren = function(node) {
      return isSyntheticSlotElement(node) || isSyntheticShadowHost(node);
    }, getShadowParent = function(node, value) {
      const owner = getNodeOwner(node);
      if (value === owner) {
        return getShadowRoot(owner);
      } else if (value instanceof Element) {
        if (getNodeNearestOwnerKey(node) === getNodeNearestOwnerKey(value)) {
          return value;
        } else if (!isNull2(owner) && isSlotElement(value)) {
          const slotOwner = getNodeOwner(value);
          if (!isNull2(slotOwner) && isNodeOwnedBy(owner, slotOwner)) {
            return slotOwner;
          }
        }
      }
      return null;
    }, hasChildNodesPatched = function() {
      return getInternalChildNodes(this).length > 0;
    }, firstChildGetterPatched = function() {
      const childNodes = getInternalChildNodes(this);
      return childNodes[0] || null;
    }, lastChildGetterPatched = function() {
      const childNodes = getInternalChildNodes(this);
      return childNodes[childNodes.length - 1] || null;
    }, textContentGetterPatched = function() {
      return getTextContent(this);
    }, textContentSetterPatched = function(value) {
      textContextSetter.call(this, value);
    }, parentNodeGetterPatched = function() {
      const value = parentNodeGetter.call(this);
      if (isNull2(value)) {
        return value;
      }
      return getShadowParent(this, value);
    }, parentElementGetterPatched = function() {
      const value = parentNodeGetter.call(this);
      if (isNull2(value)) {
        return null;
      }
      const parentNode = getShadowParent(this, value);
      return parentNode instanceof Element ? parentNode : null;
    }, containsPatched$1 = function(otherNode) {
      if (otherNode == null || getNodeOwnerKey(this) !== getNodeOwnerKey(otherNode)) {
        return false;
      }
      return (compareDocumentPosition.call(this, otherNode) & DOCUMENT_POSITION_CONTAINED_BY) !== 0;
    }, cloneNodePatched = function(deep) {
      const clone = cloneNode.call(this, false);
      if (!deep) {
        return clone;
      }
      const childNodes = getInternalChildNodes(this);
      for (let i2 = 0, len = childNodes.length; i2 < len; i2 += 1) {
        clone.appendChild(childNodes[i2].cloneNode(true));
      }
      return clone;
    }, childNodesGetterPatched = function() {
      if (isSyntheticShadowHost(this)) {
        const owner = getNodeOwner(this);
        const filteredChildNodes = getFilteredChildNodes(this);
        const childNodes = isNull2(owner) ? filteredChildNodes : getAllMatches(owner, filteredChildNodes);
        return createStaticNodeList(childNodes);
      }
      return childNodesGetter.call(this);
    }, getNearestRoot = function(node) {
      const ownerNode = getNodeOwner(node);
      if (isNull2(ownerNode)) {
        return getRootNode.call(node);
      }
      return getShadowRoot(ownerNode);
    }, getRootNodePatched$3 = function(options) {
      return options?.composed ? getRootNode.call(this, options) : getNearestRoot(this);
    }, compareDocumentPositionPatched = function(otherNode) {
      if (this === otherNode) {
        return 0;
      } else if (getRootNodePatched$3.call(this) === otherNode) {
        return 10;
      } else if (getNodeOwnerKey(this) !== getNodeOwnerKey(otherNode)) {
        return 35;
      }
      return compareDocumentPosition.call(this, otherNode);
    }, isEventListenerOrEventListenerObject$1 = function(fnOrObj) {
      return isFunction2(fnOrObj) || isObject2(fnOrObj) && !isNull2(fnOrObj) && isFunction2(fnOrObj.handleEvent);
    }, shouldInvokeListener = function(event, target, currentTarget) {
      if (target === currentTarget) {
        return true;
      }
      let composedPath2 = ComposedPathMap.get(event);
      if (isUndefined2(composedPath2)) {
        composedPath2 = event.composedPath();
        ComposedPathMap.set(event, composedPath2);
      }
      return composedPath2.includes(currentTarget);
    }, getEventListenerWrapper = function(fnOrObj) {
      if (!isEventListenerOrEventListenerObject$1(fnOrObj)) {
        return fnOrObj;
      }
      let wrapperFn = EventListenerMap.get(fnOrObj);
      if (isUndefined2(wrapperFn)) {
        wrapperFn = function(event) {
          const currentTarget = eventCurrentTargetGetter.call(event);
          if (false) {
            assert.invariant(isFalse2(isSyntheticShadowHost(currentTarget)), "This routine should not be used to wrap event listeners for host elements and shadow roots.");
          }
          const actualTarget = getActualTarget(event);
          if (!shouldInvokeListener(event, actualTarget, currentTarget)) {
            return;
          }
          return isFunction2(fnOrObj) ? fnOrObj.call(this, event) : fnOrObj.handleEvent && fnOrObj.handleEvent(event);
        };
        EventListenerMap.set(fnOrObj, wrapperFn);
      }
      return wrapperFn;
    }, getEventHandler = function(listener) {
      if (isFunction2(listener)) {
        return listener;
      } else {
        return listener.handleEvent;
      }
    }, isEventListenerOrEventListenerObject = function(listener) {
      return isFunction2(listener) || isFunction2(listener?.handleEvent);
    }, getEventMap = function(elm) {
      let listenerInfo = customElementToWrappedListeners.get(elm);
      if (isUndefined2(listenerInfo)) {
        listenerInfo = create2(null);
        customElementToWrappedListeners.set(elm, listenerInfo);
      }
      return listenerInfo;
    }, getActualTarget = function(event) {
      return eventToShadowRootMap.get(event) ?? eventTargetGetter.call(event);
    }, getManagedShadowRootListener = function(listener) {
      if (!isEventListenerOrEventListenerObject(listener)) {
        throw new TypeError();
      }
      let managedListener = shadowRootEventListenerMap.get(listener);
      if (isUndefined2(managedListener)) {
        managedListener = {
          identity: listener,
          placement: 1,
          handleEvent(event) {
            let currentTarget = eventCurrentTargetGetter.call(event);
            if (!isInstanceOfNativeShadowRoot(currentTarget)) {
              currentTarget = getShadowRoot(currentTarget);
            }
            const actualTarget = getActualTarget(event);
            if (shouldInvokeListener(event, actualTarget, currentTarget)) {
              getEventHandler(listener).call(currentTarget, event);
            }
          }
        };
        shadowRootEventListenerMap.set(listener, managedListener);
      }
      return managedListener;
    }, getManagedCustomElementListener = function(listener) {
      if (!isEventListenerOrEventListenerObject(listener)) {
        throw new TypeError();
      }
      let managedListener = customElementEventListenerMap.get(listener);
      if (isUndefined2(managedListener)) {
        managedListener = {
          identity: listener,
          placement: 0,
          handleEvent(event) {
            const currentTarget = eventCurrentTargetGetter.call(event);
            const actualTarget = getActualTarget(event);
            if (shouldInvokeListener(event, actualTarget, currentTarget)) {
              getEventHandler(listener).call(currentTarget, event);
            }
          }
        };
        customElementEventListenerMap.set(listener, managedListener);
      }
      return managedListener;
    }, indexOfManagedListener = function(listeners, listener) {
      return ArrayFindIndex.call(listeners, (l) => l.identity === listener.identity);
    }, domListener = function(evt) {
      let immediatePropagationStopped = false;
      let propagationStopped = false;
      const { type, stopImmediatePropagation, stopPropagation } = evt;
      const currentTarget = eventCurrentTargetGetter.call(evt);
      const listenerMap = getEventMap(currentTarget);
      const listeners = listenerMap[type];
      defineProperty2(evt, "stopImmediatePropagation", {
        value() {
          immediatePropagationStopped = true;
          stopImmediatePropagation.call(evt);
        },
        writable: true,
        enumerable: true,
        configurable: true
      });
      defineProperty2(evt, "stopPropagation", {
        value() {
          propagationStopped = true;
          stopPropagation.call(evt);
        },
        writable: true,
        enumerable: true,
        configurable: true
      });
      const bookkeeping = ArraySlice2.call(listeners);
      function invokeListenersByPlacement(placement) {
        forEach2.call(bookkeeping, (listener) => {
          if (isFalse2(immediatePropagationStopped) && listener.placement === placement) {
            if (indexOfManagedListener(listeners, listener) !== -1) {
              listener.handleEvent.call(void 0, evt);
            }
          }
        });
      }
      eventToContextMap.set(
        evt,
        1
        /* EventListenerContext.SHADOW_ROOT_LISTENER */
      );
      invokeListenersByPlacement(
        1
        /* EventListenerContext.SHADOW_ROOT_LISTENER */
      );
      if (isFalse2(immediatePropagationStopped) && isFalse2(propagationStopped)) {
        eventToContextMap.set(
          evt,
          0
          /* EventListenerContext.CUSTOM_ELEMENT_LISTENER */
        );
        invokeListenersByPlacement(
          0
          /* EventListenerContext.CUSTOM_ELEMENT_LISTENER */
        );
      }
      eventToContextMap.set(
        evt,
        2
        /* EventListenerContext.UNKNOWN_LISTENER */
      );
    }, attachDOMListener = function(elm, type, managedListener) {
      const listenerMap = getEventMap(elm);
      let listeners = listenerMap[type];
      if (isUndefined2(listeners)) {
        listeners = listenerMap[type] = [];
      }
      if (indexOfManagedListener(listeners, managedListener) !== -1) {
        return;
      }
      if (listeners.length === 0) {
        addEventListener.call(elm, type, domListener);
      }
      ArrayPush2.call(listeners, managedListener);
    }, detachDOMListener = function(elm, type, managedListener) {
      const listenerMap = getEventMap(elm);
      let index;
      let listeners;
      if (!isUndefined2(listeners = listenerMap[type]) && (index = indexOfManagedListener(listeners, managedListener)) !== -1) {
        ArraySplice2.call(listeners, index, 1);
        if (listeners.length === 0) {
          removeEventListener.call(elm, type, domListener);
        }
      }
    }, addCustomElementEventListener = function(type, listener, _options) {
      if (false) {
        if (!isEventListenerOrEventListenerObject(listener)) {
          throw new TypeError(`Invalid second argument for Element.addEventListener() in ${toString2(this)} for event "${type}". Expected EventListener or EventListenerObject but received ${toString2(listener)}.`);
        }
      }
      if (isEventListenerOrEventListenerObject(listener)) {
        const managedListener = getManagedCustomElementListener(listener);
        attachDOMListener(this, type, managedListener);
      }
    }, removeCustomElementEventListener = function(type, listener, _options) {
      if (isEventListenerOrEventListenerObject(listener)) {
        const managedListener = getManagedCustomElementListener(listener);
        detachDOMListener(this, type, managedListener);
      }
    }, addShadowRootEventListener = function(sr, type, listener, _options) {
      if (false) {
        if (!isEventListenerOrEventListenerObject(listener)) {
          throw new TypeError(`Invalid second argument for ShadowRoot.addEventListener() in ${toString2(sr)} for event "${type}". Expected EventListener or EventListenerObject but received ${toString2(listener)}.`);
        }
      }
      if (isEventListenerOrEventListenerObject(listener)) {
        const elm = getHost(sr);
        const managedListener = getManagedShadowRootListener(listener);
        attachDOMListener(elm, type, managedListener);
      }
    }, removeShadowRootEventListener = function(sr, type, listener, _options) {
      if (isEventListenerOrEventListenerObject(listener)) {
        const elm = getHost(sr);
        const managedListener = getManagedShadowRootListener(listener);
        detachDOMListener(elm, type, managedListener);
      }
    }, hasInternalSlot = function(root) {
      return InternalSlot.has(root);
    }, getInternalSlot = function(root) {
      const record = InternalSlot.get(root);
      if (isUndefined2(record)) {
        throw new TypeError();
      }
      return record;
    }, getShadowRootResolver = function(node) {
      return node[KEY__SHADOW_RESOLVER2];
    }, setShadowRootResolver = function(node, fn) {
      node[KEY__SHADOW_RESOLVER2] = fn;
    }, isDelegatingFocus = function(host) {
      return getInternalSlot(host).delegatesFocus;
    }, getHost = function(root) {
      return getInternalSlot(root).host;
    }, getShadowRoot = function(elm) {
      return getInternalSlot(elm).shadowRoot;
    }, isSyntheticShadowHost = function(node) {
      const shadowRootRecord = InternalSlot.get(node);
      return !isUndefined2(shadowRootRecord) && node === shadowRootRecord.host;
    }, isSyntheticShadowRoot = function(node) {
      const shadowRootRecord = InternalSlot.get(node);
      return !isUndefined2(shadowRootRecord) && node === shadowRootRecord.shadowRoot;
    }, attachShadow = function(elm, options) {
      if (InternalSlot.has(elm)) {
        throw new Error(`Failed to execute 'attachShadow' on 'Element': Shadow root cannot be created on a host which already hosts a shadow tree.`);
      }
      const { mode, delegatesFocus } = options;
      const doc = getOwnerDocument(elm);
      const sr = createDocumentFragment.call(doc);
      const record = {
        mode,
        delegatesFocus: !!delegatesFocus,
        host: elm,
        shadowRoot: sr
      };
      InternalSlot.set(sr, record);
      InternalSlot.set(elm, record);
      const shadowResolver = () => sr;
      const x = shadowResolver.nodeKey = uid++;
      setNodeKey(elm, x);
      setShadowRootResolver(sr, shadowResolver);
      setPrototypeOf2(sr, SyntheticShadowRoot.prototype);
      return sr;
    }, containsPatched = function(otherNode) {
      if (this === otherNode) {
        return true;
      }
      const host = getHost(this);
      return (compareDocumentPosition.call(host, otherNode) & DOCUMENT_POSITION_CONTAINED_BY) !== 0 && isNodeOwnedBy(host, otherNode);
    }, disallowedGetElementById = function() {
      throw new Error(`Disallowed method "getElementById" on ShadowRoot.`);
    }, SyntheticShadowRoot = function() {
      throw new TypeError("Illegal constructor");
    }, isSyntheticOrNativeShadowRoot = function(node) {
      return isSyntheticShadowRoot(node) || isInstanceOfNativeShadowRoot(node);
    }, getOwnerDocument = function(node) {
      const doc = ownerDocumentGetter.call(node);
      return doc === null ? node : doc;
    }, getOwnerWindow = function(node) {
      const doc = getOwnerDocument(node);
      const win = defaultViewGetter.call(doc);
      if (win === null) {
        throw new TypeError();
      }
      return win;
    }, isGlobalPatchingSkipped = function(node) {
      if (isUndefined2(skipGlobalPatching)) {
        const ownerDocument = getOwnerDocument(node);
        skipGlobalPatching = ownerDocument.body && getAttribute.call(ownerDocument.body, "data-global-patching-bypass") === "temporary-bypass";
      }
      return isTrue2(skipGlobalPatching);
    }, arrayFromCollection = function(collection) {
      const size = collection.length;
      const cloned = [];
      if (size > 0) {
        for (let i2 = 0; i2 < size; i2++) {
          cloned[i2] = collection[i2];
        }
      }
      return cloned;
    }, pathComposer = function(startNode, composed) {
      const composedPath2 = [];
      let startRoot;
      if (startNode instanceof Window) {
        startRoot = startNode;
      } else if (startNode instanceof _Node) {
        startRoot = startNode.getRootNode();
      } else {
        return composedPath2;
      }
      let current = startNode;
      while (!isNull2(current)) {
        composedPath2.push(current);
        if (current instanceof Element || current instanceof Text) {
          const assignedSlot = current.assignedSlot;
          if (!isNull2(assignedSlot)) {
            current = assignedSlot;
          } else {
            current = current.parentNode;
          }
        } else if (isSyntheticOrNativeShadowRoot(current) && (composed || current !== startRoot)) {
          current = current.host;
        } else if (current instanceof _Node) {
          current = current.parentNode;
        } else {
          current = null;
        }
      }
      let doc;
      if (startNode instanceof Window) {
        doc = startNode.document;
      } else {
        doc = getOwnerDocument(startNode);
      }
      if (composedPath2[composedPath2.length - 1] === doc) {
        composedPath2.push(window);
      }
      return composedPath2;
    }, retarget = function(refNode, path) {
      if (isNull2(refNode)) {
        return null;
      }
      const refNodePath = pathComposer(refNode, true);
      const p$ = path;
      for (let i2 = 0, ancestor, lastRoot, root, rootIdx; i2 < p$.length; i2++) {
        ancestor = p$[i2];
        root = ancestor instanceof Window ? ancestor : ancestor.getRootNode();
        if (!isSyntheticOrNativeShadowRoot(root)) {
          return ancestor;
        }
        if (root !== lastRoot) {
          rootIdx = refNodePath.indexOf(root);
          lastRoot = root;
        }
        if (!isUndefined2(rootIdx) && rootIdx > -1) {
          return ancestor;
        }
      }
      return null;
    }, fauxElementFromPoint = function(context, doc, left, top) {
      const element = elementFromPoint.call(doc, left, top);
      if (isNull2(element)) {
        return element;
      }
      return retarget(context, pathComposer(element, true));
    }, elemFromPoint = function(left, top) {
      return fauxElementFromPoint(this, this, left, top);
    }, elemsFromPoint = function(left, top) {
      return fauxElementsFromPoint(this, this, left, top);
    }, maybeSanitize = function(value) {
      if (lwcRuntimeFlags.DISABLE_NATIVE_SHADOWROOT_SINK_SANITIZATION) {
        return value;
      }
      const sanitize = globalThis[KEY__SANITIZE_HTML_CONTENT];
      return isFunction2(sanitize) ? sanitize(value) : value;
    }, isLocked = function(proto, name) {
      const descriptor = getOwnPropertyDescriptor2(proto, name);
      return descriptor?.configurable === false;
    }, PatchedCustomEvent = function(type, eventInitDict) {
      const event = new CustomEventConstructor(type, eventInitDict);
      const isComposed = !!(eventInitDict && eventInitDict.composed);
      Object.defineProperties(event, {
        composed: {
          get() {
            return isComposed;
          },
          configurable: true,
          enumerable: true
        }
      });
      return event;
    }, getNodeObservers = function(node) {
      return node[observerLookupField];
    }, setNodeObservers = function(node, observers) {
      node[observerLookupField] = observers;
    }, retargetMutationRecord = function(originalRecord) {
      const { addedNodes, removedNodes, target, type } = originalRecord;
      const retargetedRecord = create2(MutationRecord.prototype);
      defineProperties2(retargetedRecord, {
        addedNodes: {
          get() {
            return addedNodes;
          },
          enumerable: true,
          configurable: true
        },
        removedNodes: {
          get() {
            return removedNodes;
          },
          enumerable: true,
          configurable: true
        },
        type: {
          get() {
            return type;
          },
          enumerable: true,
          configurable: true
        },
        target: {
          get() {
            return target.shadowRoot;
          },
          enumerable: true,
          configurable: true
        }
      });
      return retargetedRecord;
    }, isQualifiedObserver = function(observer2, target) {
      let parentNode = target;
      while (!isNull2(parentNode)) {
        const parentNodeObservers = getNodeObservers(parentNode);
        if (!isUndefined2(parentNodeObservers) && (parentNodeObservers[0] === observer2 || // perf optimization to check for the first item is a match
        ArrayIndexOf2.call(parentNodeObservers, observer2) !== -1)) {
          return true;
        }
        parentNode = parentNode.parentNode;
      }
      return false;
    }, filterMutationRecords = function(mutations, observer2) {
      const result = [];
      for (const record of mutations) {
        const { target, type } = record;
        if (type === "childList" && !isUndefined2(getNodeKey(target))) {
          const { addedNodes } = record;
          if (addedNodes.length > 0) {
            const sampleNode = addedNodes[0];
            if (isQualifiedObserver(observer2, sampleNode)) {
              const nodeObservers = getNodeObservers(target);
              if (nodeObservers && (nodeObservers[0] === observer2 || ArrayIndexOf2.call(nodeObservers, observer2) !== -1)) {
                ArrayPush2.call(result, record);
              } else {
                ArrayPush2.call(result, retargetMutationRecord(record));
              }
            }
          } else {
            const { removedNodes } = record;
            const shadowRoot = target.shadowRoot;
            const sampleNode = removedNodes[0];
            if (getNodeNearestOwnerKey(target) === getNodeNearestOwnerKey(sampleNode) && // trickery: sampleNode is slot content
            isQualifiedObserver(observer2, target)) {
              ArrayPush2.call(result, record);
            } else if (shadowRoot) {
              const shadowRootObservers = getNodeObservers(shadowRoot);
              if (shadowRootObservers && (shadowRootObservers[0] === observer2 || ArrayIndexOf2.call(shadowRootObservers, observer2) !== -1)) {
                ArrayPush2.call(result, retargetMutationRecord(record));
              }
            }
          }
        } else {
          if (isQualifiedObserver(observer2, target)) {
            ArrayPush2.call(result, record);
          }
        }
      }
      return result;
    }, getWrappedCallback = function(callback) {
      let wrappedCallback = callback[wrapperLookupField];
      if (isUndefined2(wrappedCallback)) {
        wrappedCallback = callback[wrapperLookupField] = (mutations, observer2) => {
          const filteredRecords = filterMutationRecords(mutations, observer2);
          if (filteredRecords.length === 0) {
            return;
          }
          callback.call(observer2, filteredRecords, observer2);
        };
      }
      return wrappedCallback;
    }, PatchedMutationObserver = function(callback) {
      const wrappedCallback = getWrappedCallback(callback);
      const observer2 = new OriginalMutationObserver(wrappedCallback);
      return observer2;
    }, patchedDisconnect = function() {
      originalDisconnect.call(this);
      const observedNodes = observerToNodesMap.get(this);
      if (!isUndefined2(observedNodes)) {
        forEach2.call(observedNodes, (observedNode) => {
          const observers = observedNode[observerLookupField];
          if (!isUndefined2(observers)) {
            const index = ArrayIndexOf2.call(observers, this);
            if (index !== -1) {
              ArraySplice2.call(observers, index, 1);
            }
          }
        });
        observedNodes.length = 0;
      }
    }, patchedObserve = function(target, options) {
      let targetObservers = getNodeObservers(target);
      if (isUndefined2(targetObservers)) {
        targetObservers = [];
        setNodeObservers(target, targetObservers);
      }
      if (ArrayIndexOf2.call(targetObservers, this) === -1) {
        ArrayPush2.call(targetObservers, this);
      }
      if (isSyntheticShadowRoot(target)) {
        target = target.host;
      }
      if (observerToNodesMap.has(this)) {
        const observedNodes = observerToNodesMap.get(this);
        if (ArrayIndexOf2.call(observedNodes, target) === -1) {
          ArrayPush2.call(observedNodes, target);
        }
      } else {
        observerToNodesMap.set(this, [target]);
      }
      return originalObserve.call(this, target, options);
    }, patchedTakeRecords = function() {
      return filterMutationRecords(originalTakeRecords.call(this), this);
    }, patchedAddEventListener = function(type, listener, optionsOrCapture) {
      if (isSyntheticShadowHost(this)) {
        return addCustomElementEventListener.apply(this, arguments);
      }
      if (this instanceof _Node && isInstanceOfNativeShadowRoot(getRootNodePatched$1.call(this))) {
        return addEventListener.apply(this, arguments);
      }
      if (arguments.length < 2) {
        const args = ArraySlice2.call(arguments);
        if (args.length > 1) {
          args[1] = getEventListenerWrapper(args[1]);
        }
        return addEventListener.apply(this, args);
      }
      const wrappedListener = getEventListenerWrapper(listener);
      return addEventListener.call(this, type, wrappedListener, optionsOrCapture);
    }, patchedRemoveEventListener = function(_type, _listener, _optionsOrCapture) {
      if (isSyntheticShadowHost(this)) {
        return removeCustomElementEventListener.apply(this, arguments);
      }
      const args = ArraySlice2.call(arguments);
      if (arguments.length > 1) {
        args[1] = getEventListenerWrapper(args[1]);
      }
      removeEventListener.apply(this, args);
      removeEventListener.apply(this, arguments);
    }, patchedCurrentTargetGetter = function() {
      const currentTarget = eventCurrentTargetGetter.call(this);
      if (isNull2(currentTarget)) {
        return null;
      }
      if (eventToContextMap.get(this) === 1) {
        return getShadowRoot(currentTarget);
      }
      return currentTarget;
    }, patchedTargetGetter = function() {
      const originalTarget = eventTargetGetter.call(this);
      if (!(originalTarget instanceof _Node)) {
        return originalTarget;
      }
      const doc = getOwnerDocument(originalTarget);
      const composedPath2 = pathComposer(originalTarget, this.composed);
      const originalCurrentTarget = eventCurrentTargetGetter.call(this);
      if (!(originalCurrentTarget instanceof _Node)) {
        if (isNull2(originalCurrentTarget) && isUndefined2(getNodeOwnerKey(originalTarget))) {
          return originalTarget;
        }
        return retarget(doc, composedPath2);
      } else if (originalCurrentTarget === doc || originalCurrentTarget === doc.body) {
        if (isUndefined2(getNodeOwnerKey(originalTarget))) {
          return originalTarget;
        }
        return retarget(doc, composedPath2);
      }
      let actualCurrentTarget = originalCurrentTarget;
      let actualPath = composedPath2;
      if (isSyntheticShadowHost(originalCurrentTarget)) {
        const context = eventToContextMap.get(this);
        if (context === 1) {
          actualCurrentTarget = getShadowRoot(originalCurrentTarget);
        }
      }
      if (isSyntheticShadowHost(originalTarget) && eventToShadowRootMap.has(this)) {
        actualPath = pathComposer(getShadowRoot(originalTarget), this.composed);
      }
      return retarget(actualCurrentTarget, actualPath);
    }, patchedComposedPathValue = function() {
      const originalTarget = eventTargetGetter.call(this);
      if (!(originalTarget instanceof _Node)) {
        return [];
      }
      const hasShadowRoot = Boolean(originalTarget.shadowRoot);
      const hasSyntheticShadowRootAttached = hasInternalSlot(originalTarget);
      if (hasShadowRoot && !hasSyntheticShadowRootAttached) {
        return composedPath.call(this);
      }
      const originalCurrentTarget = eventCurrentTargetGetter.call(this);
      if (isNull2(originalCurrentTarget)) {
        return [];
      }
      let actualTarget = originalTarget;
      if (isSyntheticShadowHost(originalTarget) && eventToShadowRootMap.has(this)) {
        actualTarget = getShadowRoot(originalTarget);
      }
      return pathComposer(actualTarget, this.composed);
    }, retargetRelatedTarget = function(Ctor) {
      const relatedTargetGetter = getOwnPropertyDescriptor2(Ctor.prototype, "relatedTarget").get;
      defineProperty2(Ctor.prototype, "relatedTarget", {
        get() {
          const relatedTarget = relatedTargetGetter.call(this);
          if (isNull2(relatedTarget)) {
            return null;
          }
          if (!(relatedTarget instanceof _Node) || !isNodeShadowed(relatedTarget)) {
            return relatedTarget;
          }
          let pointOfReference = eventCurrentTargetGetter.call(this);
          if (isNull2(pointOfReference)) {
            pointOfReference = getOwnerDocument(relatedTarget);
          }
          return retarget(pointOfReference, pathComposer(relatedTarget, true));
        },
        enumerable: true,
        configurable: true
      });
    }, initSlotObserver = function() {
      return new MO((mutations) => {
        const slots = [];
        forEach2.call(mutations, (mutation) => {
          if (false) {
            assert.invariant(mutation.type === "childList", `Invalid mutation type: ${mutation.type}. This mutation handler for slots should only handle "childList" mutations.`);
          }
          const { target: slot } = mutation;
          if (ArrayIndexOf2.call(slots, slot) === -1) {
            ArrayPush2.call(slots, slot);
            dispatchEvent.call(slot, new CustomEvent("slotchange"));
          }
        });
      });
    }, getFilteredSlotFlattenNodes = function(slot) {
      const childNodes = arrayFromCollection(childNodesGetter.call(slot));
      return ArrayReduce.call(
        childNodes,
        // @ts-expect-error Array#reduce has a generic that is lost by our redefined ArrayReduce
        (seed, child) => {
          if (child instanceof Element && isSlotElement(child)) {
            ArrayPush2.apply(seed, getFilteredSlotFlattenNodes(child));
          } else {
            ArrayPush2.call(seed, child);
          }
          return seed;
        },
        []
      );
    }, assignedSlotGetterPatched = function() {
      const parentNode = parentNodeGetter.call(this);
      if (parentNode instanceof Element) {
        const sr = shadowRootGetter.call(parentNode);
        if (isInstanceOfNativeShadowRoot(sr)) {
          if (this instanceof Text) {
            return assignedSlotGetter.call(this);
          }
          return assignedSlotGetter$1.call(this);
        }
      }
      if (!isNull2(parentNode) && isSlotElement(parentNode) && getNodeOwnerKey(parentNode) !== getNodeOwnerKey(this)) {
        return parentNode;
      }
      return null;
    }, getNonPatchedFilteredArrayOfNodes = function(context, unfilteredNodes) {
      let filtered;
      const ownerKey = getNodeOwnerKey(context);
      if (!isUndefined2(ownerKey)) {
        if (isSyntheticShadowHost(context)) {
          const owner = getNodeOwner(context);
          if (isNull2(owner)) {
            filtered = [];
          } else if (getNodeKey(context)) {
            filtered = getAllSlottedMatches(context, unfilteredNodes);
          } else {
            filtered = getAllMatches(owner, unfilteredNodes);
          }
        } else {
          filtered = ArrayFilter2.call(unfilteredNodes, (elm) => getNodeNearestOwnerKey(elm) === ownerKey);
        }
      } else if (context instanceof HTMLBodyElement) {
        filtered = ArrayFilter2.call(
          unfilteredNodes,
          // Note: we deviate from native shadow here, but are not fixing
          // due to backwards compat: https://github.com/salesforce/lwc/pull/3103
          (elm) => isUndefined2(getNodeOwnerKey(elm)) || isGlobalPatchingSkipped(context)
        );
      } else {
        filtered = ArraySlice2.call(unfilteredNodes);
      }
      return filtered;
    }, innerHTMLGetterPatched = function() {
      const childNodes = getInternalChildNodes(this);
      let innerHTML = "";
      for (let i2 = 0, len = childNodes.length; i2 < len; i2 += 1) {
        innerHTML += getOuterHTML(childNodes[i2]);
      }
      return innerHTML;
    }, outerHTMLGetterPatched = function() {
      return getOuterHTML(this);
    }, attachShadowPatched = function(options) {
      if (options[KEY__SYNTHETIC_MODE2]) {
        return attachShadow(this, options);
      }
      if (hasInternalSlot(this)) {
        throw new Error(nativeAttachShadowErrorMessage);
      }
      return attachShadow$1.call(this, options);
    }, shadowRootGetterPatched = function() {
      if (isSyntheticShadowHost(this)) {
        const shadow = getShadowRoot(this);
        if (shadow.mode === "open") {
          return shadow;
        }
      }
      return shadowRootGetter.call(this);
    }, childrenGetterPatched = function() {
      const owner = getNodeOwner(this);
      const filteredChildNodes = getFilteredChildNodes(this);
      const childNodes = isNull2(owner) ? filteredChildNodes : getAllMatches(owner, filteredChildNodes);
      return createStaticHTMLCollection(ArrayFilter2.call(childNodes, (node) => node instanceof Element));
    }, childElementCountGetterPatched = function() {
      return this.children.length;
    }, firstElementChildGetterPatched = function() {
      return this.children[0] || null;
    }, lastElementChildGetterPatched = function() {
      const { children } = this;
      return children.item(children.length - 1) || null;
    }, querySelectorPatched = function() {
      const nodeList = arrayFromCollection(querySelectorAll$1.apply(this, ArraySlice2.call(arguments)));
      if (isSyntheticShadowHost(this)) {
        const owner = getNodeOwner(this);
        if (!isUndefined2(getNodeKey(this))) {
          return getFirstSlottedMatch(this, nodeList);
        } else if (isNull2(owner)) {
          return null;
        } else {
          return getFirstMatch(owner, nodeList);
        }
      } else if (isNodeShadowed(this)) {
        const ownerKey = getNodeOwnerKey(this);
        if (!isUndefined2(ownerKey)) {
          const elm = ArrayFind.call(nodeList, (elm2) => getNodeNearestOwnerKey(elm2) === ownerKey);
          return isUndefined2(elm) ? null : elm;
        } else {
          return nodeList.length === 0 ? null : nodeList[0];
        }
      } else {
        if (!(this instanceof HTMLBodyElement)) {
          const elm2 = nodeList[0];
          return isUndefined2(elm2) ? null : elm2;
        }
        const elm = ArrayFind.call(nodeList, (elm2) => isUndefined2(getNodeOwnerKey(elm2)) || isGlobalPatchingSkipped(this));
        return isUndefined2(elm) ? null : elm;
      }
    }, getFilteredArrayOfNodes = function(context, unfilteredNodes) {
      let filtered;
      if (isSyntheticShadowHost(context)) {
        const owner = getNodeOwner(context);
        if (!isUndefined2(getNodeKey(context))) {
          filtered = getAllSlottedMatches(context, unfilteredNodes);
        } else if (isNull2(owner)) {
          filtered = [];
        } else {
          filtered = getAllMatches(owner, unfilteredNodes);
        }
      } else if (isNodeShadowed(context)) {
        const ownerKey = getNodeOwnerKey(context);
        if (!isUndefined2(ownerKey)) {
          filtered = ArrayFilter2.call(unfilteredNodes, (elm) => getNodeNearestOwnerKey(elm) === ownerKey);
        } else {
          filtered = ArraySlice2.call(unfilteredNodes);
        }
      } else {
        if (context instanceof HTMLBodyElement) {
          filtered = ArrayFilter2.call(unfilteredNodes, (elm) => isUndefined2(getNodeOwnerKey(elm)) || isGlobalPatchingSkipped(context));
        } else {
          filtered = ArraySlice2.call(unfilteredNodes);
        }
      }
      return filtered;
    }, filterSequentiallyFocusableElements = function(elements) {
      return elements.filter((element) => {
        if (hasAttribute.call(element, "tabindex")) {
          return getAttribute.call(element, "tabindex") === "0";
        }
        if (formElementTagNames.has(tagNameGetter.call(element))) {
          return !hasAttribute.call(element, "disabled");
        }
        return true;
      });
    }, isVisible = function(element) {
      const { width, height } = getBoundingClientRect.call(element);
      const noZeroSize = width > 0 || height > 0;
      const isAreaElement = element.tagName === "AREA";
      return (noZeroSize || isAreaElement) && getComputedStyle(element).visibility !== "hidden";
    }, isTabbable = function(element) {
      if (isSyntheticShadowHost(element) && isDelegatingFocus(element)) {
        return false;
      }
      return matches.call(element, FocusableSelector) && isVisible(element);
    }, hostElementFocus = function() {
      const _rootNode = getRootNodePatched.call(this);
      if (_rootNode === this) {
        const focusable = querySelector.call(this, FocusableSelector);
        if (!isNull2(focusable)) {
          focusable.focus.apply(focusable, arguments);
        }
        return;
      }
      const rootNode = _rootNode;
      if (rootNode.activeElement === this) {
        return;
      }
      const focusables = arrayFromCollection(querySelectorAll$1.call(this, FocusableSelector));
      let didFocus = false;
      while (!didFocus && focusables.length !== 0) {
        const focusable = focusables.shift();
        focusable.focus.apply(focusable, arguments);
        const currentRootNode = focusable.getRootNode();
        didFocus = currentRootNode.activeElement === focusable;
      }
    }, getTabbableSegments = function(host) {
      const doc = getOwnerDocument(host);
      const all = filterSequentiallyFocusableElements(arrayFromCollection(querySelectorAll2.call(doc, FocusableSelector)));
      const inner = filterSequentiallyFocusableElements(arrayFromCollection(querySelectorAll$1.call(host, FocusableSelector)));
      if (false) {
        assert.invariant(getAttribute.call(host, "tabindex") === "-1" || isDelegatingFocus(host), `The focusin event is only relevant when the tabIndex property is -1 on the host.`);
      }
      const firstChild = inner[0];
      const lastChild = inner[inner.length - 1];
      const hostIndex = ArrayIndexOf2.call(all, host);
      if (hostIndex === -1 && inner.length === 0) {
        const nextIndex = ArrayFindIndex.call(all, (element) => {
          return (compareDocumentPosition.call(host, element) & DOCUMENT_POSITION_FOLLOWING) !== 0;
        });
        const boundary = nextIndex === -1 ? all.length : nextIndex;
        return {
          prev: ArraySlice2.call(all, 0, boundary),
          inner,
          next: ArraySlice2.call(all, boundary)
        };
      }
      const firstChildIndex = hostIndex > -1 ? hostIndex : ArrayIndexOf2.call(all, firstChild);
      const lastChildIndex = inner.length === 0 ? firstChildIndex + 1 : ArrayIndexOf2.call(all, lastChild) + 1;
      const prev = ArraySlice2.call(all, 0, firstChildIndex);
      const next = ArraySlice2.call(all, lastChildIndex);
      return {
        prev,
        inner,
        next
      };
    }, getActiveElement = function(host) {
      const doc = getOwnerDocument(host);
      const activeElement = DocumentPrototypeActiveElement.call(doc);
      if (isNull2(activeElement)) {
        return activeElement;
      }
      return (compareDocumentPosition.call(host, activeElement) & DOCUMENT_POSITION_CONTAINED_BY) !== 0 ? activeElement : null;
    }, relatedTargetPosition = function(host, relatedTarget) {
      const pos = compareDocumentPosition.call(host, relatedTarget);
      if (pos & DOCUMENT_POSITION_CONTAINED_BY) {
        return 0;
      } else if (pos & DOCUMENT_POSITION_PRECEDING) {
        return 1;
      } else if (pos & DOCUMENT_POSITION_FOLLOWING) {
        return 2;
      }
      return -1;
    }, muteEvent = function(event) {
      event.preventDefault();
      event.stopPropagation();
    }, muteFocusEventsDuringExecution = function(win, func) {
      windowAddEventListener.call(win, "focusin", muteEvent, true);
      windowAddEventListener.call(win, "focusout", muteEvent, true);
      func();
      windowRemoveEventListener.call(win, "focusin", muteEvent, true);
      windowRemoveEventListener.call(win, "focusout", muteEvent, true);
    }, focusOnNextOrBlur = function(segment, target, relatedTarget) {
      const win = getOwnerWindow(relatedTarget);
      const next = getNextTabbable(segment, relatedTarget);
      if (isNull2(next)) {
        muteFocusEventsDuringExecution(win, () => {
          target.blur();
        });
      } else {
        muteFocusEventsDuringExecution(win, () => {
          next.focus();
        });
      }
    }, disableKeyboardFocusNavigationRoutines = function() {
      letBrowserHandleFocus = true;
    }, enableKeyboardFocusNavigationRoutines = function() {
      letBrowserHandleFocus = false;
    }, isKeyboardFocusNavigationRoutineEnabled = function() {
      return !letBrowserHandleFocus;
    }, skipHostHandler = function(event) {
      if (letBrowserHandleFocus) {
        return;
      }
      const host = eventCurrentTargetGetter.call(event);
      const target = eventTargetGetter.call(event);
      if (host !== target) {
        return;
      }
      const relatedTarget = focusEventRelatedTargetGetter.call(event);
      if (isNull2(relatedTarget)) {
        return;
      }
      const segments = getTabbableSegments(host);
      const position = relatedTargetPosition(host, relatedTarget);
      if (position === 1) {
        const findTabbableElms = isTabbableFrom.bind(null, host.getRootNode());
        const first = ArrayFind.call(segments.inner, findTabbableElms);
        if (!isUndefined2(first)) {
          const win = getOwnerWindow(first);
          muteFocusEventsDuringExecution(win, () => {
            first.focus();
          });
        } else {
          focusOnNextOrBlur(segments.next, target, relatedTarget);
        }
      } else if (host === target) {
        focusOnNextOrBlur(ArrayReverse2.call(segments.prev), target, relatedTarget);
      }
    }, skipShadowHandler = function(event) {
      if (letBrowserHandleFocus) {
        return;
      }
      const relatedTarget = focusEventRelatedTargetGetter.call(event);
      if (isNull2(relatedTarget)) {
        return;
      }
      const host = eventCurrentTargetGetter.call(event);
      const segments = getTabbableSegments(host);
      if (ArrayIndexOf2.call(segments.inner, relatedTarget) !== -1) {
        return;
      }
      const target = eventTargetGetter.call(event);
      const position = relatedTargetPosition(host, relatedTarget);
      if (position === 1) {
        focusOnNextOrBlur(segments.next, target, relatedTarget);
      }
      if (position === 2) {
        focusOnNextOrBlur(ArrayReverse2.call(segments.prev), target, relatedTarget);
      }
    }, isTabbableFrom = function(fromRoot, toElm) {
      if (!isTabbable(toElm)) {
        return false;
      }
      const ownerDocument = getOwnerDocument(toElm);
      let root = toElm.getRootNode();
      while (root !== ownerDocument && root !== fromRoot) {
        const sr = root;
        const host = sr.host;
        if (getAttribute.call(host, "tabindex") === "-1") {
          return false;
        }
        root = host && host.getRootNode();
      }
      return true;
    }, getNextTabbable = function(tabbables, relatedTarget) {
      const len = tabbables.length;
      if (len > 0) {
        for (let i2 = 0; i2 < len; i2 += 1) {
          const next = tabbables[i2];
          if (isTabbableFrom(relatedTarget.getRootNode(), next)) {
            return next;
          }
        }
      }
      return null;
    }, handleFocus = function(elm) {
      if (false) {
        assert.invariant(isDelegatingFocus(elm), `Invalid attempt to handle focus event for ${toString2(elm)}. ${toString2(elm)} should have delegates focus true, but is not delegating focus`);
      }
      bindDocumentMousedownMouseupHandlers(elm);
      ignoreFocusIn(elm);
      addEventListener.call(elm, "focusin", skipHostHandler, true);
    }, ignoreFocus = function(elm) {
      removeEventListener.call(elm, "focusin", skipHostHandler, true);
    }, bindDocumentMousedownMouseupHandlers = function(elm) {
      const ownerDocument = getOwnerDocument(elm);
      if (!DidAddMouseEventListeners.get(ownerDocument)) {
        DidAddMouseEventListeners.set(ownerDocument, true);
        addEventListener.call(ownerDocument, "mousedown", disableKeyboardFocusNavigationRoutines, true);
        addEventListener.call(ownerDocument, "mouseup", () => {
          setTimeout(enableKeyboardFocusNavigationRoutines);
        }, true);
        addEventListener.call(ownerDocument, "dragstart", enableKeyboardFocusNavigationRoutines, true);
      }
    }, handleFocusIn = function(elm) {
      if (false) {
        assert.invariant(tabIndexGetter.call(elm) === -1, `Invalid attempt to handle focus in  ${toString2(elm)}. ${toString2(elm)} should have tabIndex -1, but has tabIndex ${tabIndexGetter.call(elm)}`);
      }
      bindDocumentMousedownMouseupHandlers(elm);
      ignoreFocus(elm);
      addEventListener.call(elm, "focusin", skipShadowHandler, true);
    }, ignoreFocusIn = function(elm) {
      removeEventListener.call(elm, "focusin", skipShadowHandler, true);
    }, tabIndexGetterPatched = function() {
      if (isDelegatingFocus(this) && isFalse2(hasAttribute.call(this, "tabindex"))) {
        return 0;
      }
      return tabIndexGetter.call(this);
    }, tabIndexSetterPatched = function(value) {
      const delegatesFocus = isDelegatingFocus(this);
      const prevValue = tabIndexGetter.call(this);
      const prevHasAttr = hasAttribute.call(this, "tabindex");
      tabIndexSetter.call(this, value);
      const currValue = tabIndexGetter.call(this);
      const currHasAttr = hasAttribute.call(this, "tabindex");
      const didValueChange = prevValue !== currValue;
      if (prevHasAttr && (didValueChange || isFalse2(currHasAttr))) {
        if (prevValue === -1) {
          ignoreFocusIn(this);
        }
        if (prevValue === 0 && delegatesFocus) {
          ignoreFocus(this);
        }
      }
      if (isFalse2(currHasAttr)) {
        return;
      }
      if (prevHasAttr && currHasAttr && isFalse2(didValueChange)) {
        return;
      }
      if (currValue === -1) {
        handleFocusIn(this);
      }
      if (currValue === 0 && delegatesFocus) {
        handleFocus(this);
      }
    }, blurPatched = function() {
      if (isDelegatingFocus(this)) {
        const currentActiveElement = getActiveElement(this);
        if (!isNull2(currentActiveElement)) {
          currentActiveElement.blur();
          return;
        }
      }
      return blur.call(this);
    }, focusPatched = function() {
      const originallyEnabled = isKeyboardFocusNavigationRoutineEnabled();
      if (originallyEnabled) {
        disableKeyboardFocusNavigationRoutines();
      }
      if (isSyntheticShadowHost(this) && isDelegatingFocus(this)) {
        hostElementFocus.call(this);
        return;
      }
      focus.apply(this, arguments);
      if (originallyEnabled) {
        enableKeyboardFocusNavigationRoutines();
      }
    }, getShadowToken = function(node) {
      return node[KEY__SHADOW_TOKEN2];
    }, setShadowToken = function(node, shadowToken) {
      node[KEY__SHADOW_TOKEN2] = shadowToken;
    }, recursivelySetShadowResolver = function(node, fn) {
      node[KEY__SHADOW_RESOLVER2] = fn;
      let child = firstChildGetter.call(node);
      while (!isNull2(child)) {
        recursivelySetShadowResolver(child, fn);
        child = nextSiblingGetter.call(child);
      }
    }, adoptChildNode = function(node, fn, shadowToken) {
      const previousNodeShadowResolver = getShadowRootResolver(node);
      if (previousNodeShadowResolver === fn) {
        return;
      }
      setShadowRootResolver(node, fn);
      if (node instanceof Element) {
        setShadowToken(node, shadowToken);
        if (isSyntheticShadowHost(node)) {
          return;
        }
        if (isUndefined2(previousNodeShadowResolver)) {
          MutationObserverObserve.call(portalObserver, node, portalObserverConfig);
        }
        const childNodes = childNodesGetter.call(node);
        for (let i2 = 0, len = childNodes.length; i2 < len; i2 += 1) {
          adoptChildNode(childNodes[i2], fn, shadowToken);
        }
      }
    }, initPortalObserver = function() {
      return new MO((mutations) => {
        forEach2.call(mutations, (mutation) => {
          const { target: elm, addedNodes, removedNodes } = mutation;
          const fn = getShadowRootResolver(elm);
          const shadowToken = getShadowToken(elm);
          for (let i2 = 0, len = removedNodes.length; i2 < len; i2 += 1) {
            const node = removedNodes[i2];
            if (!(compareDocumentPosition.call(elm, node) & _Node.DOCUMENT_POSITION_CONTAINED_BY)) {
              adoptChildNode(node, DocumentResolverFn, void 0);
            }
          }
          for (let i2 = 0, len = addedNodes.length; i2 < len; i2 += 1) {
            const node = addedNodes[i2];
            if (compareDocumentPosition.call(elm, node) & _Node.DOCUMENT_POSITION_CONTAINED_BY) {
              adoptChildNode(node, fn, shadowToken);
            }
          }
        });
      });
    }, markElementAsPortal = function(elm) {
      if (isUndefined2(portalObserver)) {
        portalObserver = initPortalObserver();
      }
      if (isUndefined2(getShadowRootResolver(elm))) {
        throw new Error(`Invalid Element`);
      }
      MutationObserverObserve.call(portalObserver, elm, portalObserverConfig);
    };
    assert = /* @__PURE__ */ Object.freeze({
      __proto__: null,
      fail: fail2,
      invariant: invariant2,
      isFalse: isFalse$12,
      isTrue: isTrue$12
    });
    const {
      /** Detached {@linkcode Object.assign}; see {@link https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/assign MDN Reference}. */
      assign: assign2,
      /** Detached {@linkcode Object.create}; see {@link https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/create MDN Reference}. */
      create: create2,
      /** Detached {@linkcode Object.defineProperties}; see {@link https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/defineProperties MDN Reference}. */
      defineProperties: defineProperties2,
      /** Detached {@linkcode Object.defineProperty}; see {@link https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/defineProperty MDN Reference}. */
      defineProperty: defineProperty2,
      /** Detached {@linkcode Object.getOwnPropertyDescriptor}; see {@link https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/getOwnPropertyDescriptor MDN Reference}. */
      getOwnPropertyDescriptor: getOwnPropertyDescriptor2,
      /** Detached {@linkcode Object.getPrototypeOf}; see {@link https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/getPrototypeOf MDN Reference}. */
      getPrototypeOf: getPrototypeOf2,
      /** Detached {@linkcode Object.hasOwnProperty}; see {@link https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/hasOwnProperty MDN Reference}. */
      hasOwnProperty: hasOwnProperty2,
      /** Detached {@linkcode Object.setPrototypeOf}; see {@link https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/setPrototypeOf MDN Reference}. */
      setPrototypeOf: setPrototypeOf2
    } = Object;
    const {
      /** Detached {@linkcode Array.isArray}; see {@link https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/isArray MDN Reference}. */
      isArray: isArray2
    } = Array;
    const {
      filter: ArrayFilter2,
      find: ArrayFind,
      findIndex: ArrayFindIndex,
      indexOf: ArrayIndexOf2,
      join: ArrayJoin2,
      map: ArrayMap2,
      push: ArrayPush2,
      reduce: ArrayReduce,
      reverse: ArrayReverse2,
      slice: ArraySlice2,
      splice: ArraySplice2,
      forEach: forEach2
      // Weird anomaly!
    } = Array.prototype;
    const OtS2 = {}.toString;
    const KEY__SHADOW_RESOLVER2 = "$shadowResolver$";
    const KEY__SHADOW_RESOLVER_PRIVATE = "$$ShadowResolverKey$$";
    const KEY__SHADOW_STATIC2 = "$shadowStaticNode$";
    const KEY__SHADOW_STATIC_PRIVATE = "$shadowStaticNodeKey$";
    const KEY__SHADOW_TOKEN2 = "$shadowToken$";
    const KEY__SHADOW_TOKEN_PRIVATE = "$$ShadowTokenKey$$";
    const KEY__SYNTHETIC_MODE2 = "$$lwc-synthetic-mode";
    const KEY__NATIVE_GET_ELEMENT_BY_ID2 = "$nativeGetElementById$";
    const KEY__NATIVE_QUERY_SELECTOR_ALL2 = "$nativeQuerySelectorAll$";
    const KEY__SANITIZE_HTML_CONTENT = "$sanitizeHtmlContent$";
    if (!globalThis.lwcRuntimeFlags) {
      Object.defineProperty(globalThis, "lwcRuntimeFlags", { value: create2(null) });
    }
    const _Node = Node;
    const nodePrototype = _Node.prototype;
    const { DOCUMENT_POSITION_CONTAINED_BY, DOCUMENT_POSITION_CONTAINS, DOCUMENT_POSITION_PRECEDING, DOCUMENT_POSITION_FOLLOWING, ELEMENT_NODE, TEXT_NODE, CDATA_SECTION_NODE, PROCESSING_INSTRUCTION_NODE, COMMENT_NODE } = _Node;
    const { appendChild, cloneNode, compareDocumentPosition, contains, getRootNode: getRootNode$1, insertBefore, removeChild, replaceChild, hasChildNodes } = nodePrototype;
    const firstChildGetter = getOwnPropertyDescriptor2(nodePrototype, "firstChild").get;
    const lastChildGetter = getOwnPropertyDescriptor2(nodePrototype, "lastChild").get;
    const textContentGetter = getOwnPropertyDescriptor2(nodePrototype, "textContent").get;
    const parentNodeGetter = getOwnPropertyDescriptor2(nodePrototype, "parentNode").get;
    const ownerDocumentGetter = getOwnPropertyDescriptor2(nodePrototype, "ownerDocument").get;
    const parentElementGetter = getOwnPropertyDescriptor2(nodePrototype, "parentElement").get;
    const textContextSetter = getOwnPropertyDescriptor2(nodePrototype, "textContent").set;
    const childNodesGetter = getOwnPropertyDescriptor2(nodePrototype, "childNodes").get;
    const nextSiblingGetter = getOwnPropertyDescriptor2(nodePrototype, "nextSibling").get;
    const isConnected = hasOwnProperty2.call(nodePrototype, "isConnected") ? getOwnPropertyDescriptor2(nodePrototype, "isConnected").get : function() {
      const doc = ownerDocumentGetter.call(this);
      return (
        // if doc is null, it means `this` is actually a document instance which
        // is always connected
        doc === null || (compareDocumentPosition.call(doc, this) & DOCUMENT_POSITION_CONTAINED_BY) !== 0
      );
    };
    const { getAttribute, getBoundingClientRect, getElementsByTagName: getElementsByTagName$1, getElementsByTagNameNS: getElementsByTagNameNS$1, hasAttribute, querySelector, querySelectorAll: querySelectorAll$1, removeAttribute, setAttribute } = Element.prototype;
    const attachShadow$1 = hasOwnProperty2.call(Element.prototype, "attachShadow") ? Element.prototype.attachShadow : () => {
      throw new TypeError("attachShadow() is not supported in current browser. Load the @lwc/synthetic-shadow polyfill and use Lightning Web Components");
    };
    const childElementCountGetter = getOwnPropertyDescriptor2(Element.prototype, "childElementCount").get;
    const firstElementChildGetter = getOwnPropertyDescriptor2(Element.prototype, "firstElementChild").get;
    const lastElementChildGetter = getOwnPropertyDescriptor2(Element.prototype, "lastElementChild").get;
    const innerTextDescriptor = getOwnPropertyDescriptor2(HTMLElement.prototype, "innerText");
    const innerTextGetter = innerTextDescriptor ? innerTextDescriptor.get : null;
    const innerTextSetter = innerTextDescriptor ? innerTextDescriptor.set : null;
    const outerTextDescriptor = getOwnPropertyDescriptor2(HTMLElement.prototype, "outerText");
    const outerTextGetter = outerTextDescriptor ? outerTextDescriptor.get : null;
    const outerTextSetter = outerTextDescriptor ? outerTextDescriptor.set : null;
    const innerHTMLDescriptor = getOwnPropertyDescriptor2(Element.prototype, "innerHTML");
    const innerHTMLGetter = innerHTMLDescriptor.get;
    const innerHTMLSetter = innerHTMLDescriptor.set;
    const outerHTMLDescriptor = getOwnPropertyDescriptor2(Element.prototype, "outerHTML");
    const outerHTMLGetter = outerHTMLDescriptor.get;
    const outerHTMLSetter = outerHTMLDescriptor.set;
    const tagNameGetter = getOwnPropertyDescriptor2(Element.prototype, "tagName").get;
    const tabIndexDescriptor = getOwnPropertyDescriptor2(HTMLElement.prototype, "tabIndex");
    const tabIndexGetter = tabIndexDescriptor.get;
    const tabIndexSetter = tabIndexDescriptor.set;
    const matches = Element.prototype.matches;
    const childrenGetter = getOwnPropertyDescriptor2(Element.prototype, "children").get;
    const { getElementsByClassName: getElementsByClassName$1 } = HTMLElement.prototype;
    const shadowRootGetter = hasOwnProperty2.call(Element.prototype, "shadowRoot") ? getOwnPropertyDescriptor2(Element.prototype, "shadowRoot").get : () => null;
    const assignedSlotGetter$1 = hasOwnProperty2.call(Element.prototype, "assignedSlot") ? getOwnPropertyDescriptor2(Element.prototype, "assignedSlot").get : () => null;
    const assignedNodes = HTMLSlotElement.prototype.assignedNodes;
    const assignedElements = HTMLSlotElement.prototype.assignedElements;
    const eventTargetGetter = getOwnPropertyDescriptor2(Event.prototype, "target").get;
    const eventCurrentTargetGetter = getOwnPropertyDescriptor2(Event.prototype, "currentTarget").get;
    const focusEventRelatedTargetGetter = getOwnPropertyDescriptor2(FocusEvent.prototype, "relatedTarget").get;
    const composedPath = hasOwnProperty2.call(Event.prototype, "composedPath") ? Event.prototype.composedPath : () => [];
    const DocumentPrototypeActiveElement = getOwnPropertyDescriptor2(Document.prototype, "activeElement").get;
    const elementFromPoint = Document.prototype.elementFromPoint;
    const elementsFromPoint = Document.prototype.elementsFromPoint;
    const defaultViewGetter = getOwnPropertyDescriptor2(Document.prototype, "defaultView").get;
    const { querySelectorAll: querySelectorAll2, getElementById: getElementById2, getElementsByClassName, getElementsByTagName, getElementsByTagNameNS } = Document.prototype;
    const { getElementsByName } = HTMLDocument.prototype;
    const { addEventListener: windowAddEventListener, removeEventListener: windowRemoveEventListener } = window;
    const MO = MutationObserver;
    const MutationObserverObserve = MO.prototype.observe;
    const NativeShadowRoot = ShadowRoot;
    const isInstanceOfNativeShadowRoot = (node) => node instanceof NativeShadowRoot;
    const nativeShadowRootInnerHTMLDescriptor = getOwnPropertyDescriptor2(NativeShadowRoot.prototype, "innerHTML");
    const nativeShadowRootSetHTMLUnsafe = NativeShadowRoot.prototype.setHTMLUnsafe;
    const eventTargetPrototype = EventTarget.prototype;
    const { addEventListener, dispatchEvent, removeEventListener } = eventTargetPrototype;
    const HostElementKey = "$$HostElementKey$$";
    const ShadowedNodeKey = "$$ShadowedNodeKey$$";
    const escapeAttrRegExp = /[&\u00A0"]/g;
    const escapeDataRegExp = /[&\u00A0<>]/g;
    const { replace, toLowerCase } = String.prototype;
    const voidElements = /* @__PURE__ */ new Set([
      "AREA",
      "BASE",
      "BR",
      "COL",
      "COMMAND",
      "EMBED",
      "HR",
      "IMG",
      "INPUT",
      "KEYGEN",
      "LINK",
      "META",
      "PARAM",
      "SOURCE",
      "TRACK",
      "WBR"
    ]);
    const plaintextParents = /* @__PURE__ */ new Set([
      "STYLE",
      "SCRIPT",
      "XMP",
      "IFRAME",
      "NOEMBED",
      "NOFRAMES",
      "PLAINTEXT",
      "NOSCRIPT"
    ]);
    const Items$1 = /* @__PURE__ */ new WeakMap();
    StaticNodeList.prototype = create2(NodeList.prototype, {
      constructor: {
        writable: true,
        configurable: true,
        value: StaticNodeList
      },
      item: {
        writable: true,
        enumerable: true,
        configurable: true,
        value(index) {
          if (!Items$1.has(this) && !lwcRuntimeFlags.ENABLE_LEGACY_ITEM_POLYFILL) {
            throw new TypeError('Cannot call "item" on object that is not a NodeList.');
          }
          return this[index];
        }
      },
      length: {
        enumerable: true,
        configurable: true,
        get() {
          return Items$1.get(this).length;
        }
      },
      // Iterator protocol
      forEach: {
        writable: true,
        enumerable: true,
        configurable: true,
        value(cb, thisArg) {
          forEach2.call(Items$1.get(this), cb, thisArg);
        }
      },
      entries: {
        writable: true,
        enumerable: true,
        configurable: true,
        value() {
          return ArrayMap2.call(Items$1.get(this), (v, i2) => [i2, v]);
        }
      },
      keys: {
        writable: true,
        enumerable: true,
        configurable: true,
        value() {
          return ArrayMap2.call(Items$1.get(this), (_v, i2) => i2);
        }
      },
      values: {
        writable: true,
        enumerable: true,
        configurable: true,
        value() {
          return Items$1.get(this);
        }
      },
      [Symbol.iterator]: {
        writable: true,
        configurable: true,
        value() {
          let nextIndex = 0;
          return {
            next: () => {
              const items = Items$1.get(this);
              return nextIndex < items.length ? {
                value: items[nextIndex++],
                done: false
              } : {
                done: true
              };
            }
          };
        }
      },
      [Symbol.toStringTag]: {
        configurable: true,
        get() {
          return "NodeList";
        }
      },
      // IE11 doesn't support Symbol.toStringTag, in which case we
      // provide the regular toString method.
      toString: {
        writable: true,
        configurable: true,
        value() {
          return "[object NodeList]";
        }
      }
    });
    setPrototypeOf2(StaticNodeList, NodeList);
    const findAncestorHostInImmediateShadowRoot = (rootNode, targetRootNode) => {
      let host;
      while (!isUndefined2(host = rootNode.host)) {
        const thisRootNode = host.getRootNode();
        if (thisRootNode === targetRootNode) {
          return host;
        }
        rootNode = thisRootNode;
      }
    };
    const Items = /* @__PURE__ */ new WeakMap();
    StaticHTMLCollection.prototype = create2(HTMLCollection.prototype, {
      constructor: {
        writable: true,
        configurable: true,
        value: StaticHTMLCollection
      },
      item: {
        writable: true,
        enumerable: true,
        configurable: true,
        value(index) {
          if (!Items.has(this) && !lwcRuntimeFlags.ENABLE_LEGACY_ITEM_POLYFILL) {
            throw new TypeError('Cannot call "item" on object that is not an HTMLCollection.');
          }
          return this[index];
        }
      },
      length: {
        enumerable: true,
        configurable: true,
        get() {
          return Items.get(this).length;
        }
      },
      // https://dom.spec.whatwg.org/#dom-htmlcollection-nameditem-key
      namedItem: {
        writable: true,
        enumerable: true,
        configurable: true,
        value(name) {
          if (name === "") {
            return null;
          }
          const items = Items.get(this);
          for (let i2 = 0, len = items.length; i2 < len; i2++) {
            const item = items[lwcRuntimeFlags.ENABLE_BROKEN_HTML_COLLECTION_NAMED_ITEM ? len : i2];
            if (name === getAttribute.call(item, "id") || name === getAttribute.call(item, "name")) {
              return item;
            }
          }
          return null;
        }
      },
      [Symbol.toStringTag]: {
        configurable: true,
        get() {
          return "HTMLCollection";
        }
      },
      // IE11 doesn't support Symbol.toStringTag, in which case we
      // provide the regular toString method.
      toString: {
        writable: true,
        configurable: true,
        value() {
          return "[object HTMLCollection]";
        }
      }
    });
    setPrototypeOf2(StaticHTMLCollection, HTMLCollection);
    const getRootNode = getRootNode$1 ?? // Polyfill for older browsers where it's not defined
    function() {
      let node = this;
      let nodeParent = parentNodeGetter.call(node);
      while (!isNull2(nodeParent)) {
        node = nodeParent;
        nodeParent = parentElementGetter.call(node);
      }
      return node;
    };
    defineProperties2(_Node.prototype, {
      firstChild: {
        get() {
          if (hasMountedChildren(this)) {
            return firstChildGetterPatched.call(this);
          }
          return firstChildGetter.call(this);
        },
        enumerable: true,
        configurable: true
      },
      lastChild: {
        get() {
          if (hasMountedChildren(this)) {
            return lastChildGetterPatched.call(this);
          }
          return lastChildGetter.call(this);
        },
        enumerable: true,
        configurable: true
      },
      textContent: {
        get() {
          if (isNodeShadowed(this) || isSyntheticShadowHost(this)) {
            return textContentGetterPatched.call(this);
          }
          return textContentGetter.call(this);
        },
        set: textContentSetterPatched,
        enumerable: true,
        configurable: true
      },
      parentNode: {
        get() {
          if (isNodeShadowed(this)) {
            return parentNodeGetterPatched.call(this);
          }
          const parentNode = parentNodeGetter.call(this);
          if (!isNull2(parentNode) && isSyntheticSlotElement(parentNode)) {
            return getNodeOwner(parentNode);
          }
          return parentNode;
        },
        enumerable: true,
        configurable: true
      },
      parentElement: {
        get() {
          if (isNodeShadowed(this)) {
            return parentElementGetterPatched.call(this);
          }
          const parentElement = parentElementGetter.call(this);
          if (!isNull2(parentElement) && isSyntheticSlotElement(parentElement)) {
            return getNodeOwner(parentElement);
          }
          return parentElement;
        },
        enumerable: true,
        configurable: true
      },
      childNodes: {
        get() {
          if (hasMountedChildren(this)) {
            return childNodesGetterPatched.call(this);
          }
          return childNodesGetter.call(this);
        },
        enumerable: true,
        configurable: true
      },
      hasChildNodes: {
        value() {
          if (hasMountedChildren(this)) {
            return hasChildNodesPatched.call(this);
          }
          return hasChildNodes.call(this);
        },
        enumerable: true,
        writable: true,
        configurable: true
      },
      compareDocumentPosition: {
        value(otherNode) {
          if (isGlobalPatchingSkipped(this)) {
            return compareDocumentPosition.call(this, otherNode);
          }
          return compareDocumentPositionPatched.call(this, otherNode);
        },
        enumerable: true,
        writable: true,
        configurable: true
      },
      contains: {
        value(otherNode) {
          if (this === otherNode) {
            return true;
          }
          if (otherNode == null) {
            return false;
          }
          if (isNodeShadowed(this) || isSyntheticShadowHost(this)) {
            return containsPatched$1.call(this, otherNode);
          }
          return contains.call(this, otherNode);
        },
        enumerable: true,
        writable: true,
        configurable: true
      },
      cloneNode: {
        value(deep) {
          if (isNodeShadowed(this) || isSyntheticShadowHost(this)) {
            return cloneNodePatched.call(this, deep);
          }
          return cloneNode.call(this, deep);
        },
        enumerable: true,
        writable: true,
        configurable: true
      },
      getRootNode: {
        value: getRootNodePatched$3,
        enumerable: true,
        configurable: true,
        writable: true
      },
      isConnected: {
        enumerable: true,
        configurable: true,
        get() {
          return isConnected.call(this);
        }
      }
    });
    const getInternalChildNodes = function(node) {
      return node.childNodes;
    };
    if (hasOwnProperty2.call(HTMLElement.prototype, "contains")) {
      defineProperty2(HTMLElement.prototype, "contains", getOwnPropertyDescriptor2(_Node.prototype, "contains"));
    }
    if (hasOwnProperty2.call(HTMLElement.prototype, "parentElement")) {
      defineProperty2(HTMLElement.prototype, "parentElement", getOwnPropertyDescriptor2(_Node.prototype, "parentElement"));
    }
    const EventListenerMap = /* @__PURE__ */ new WeakMap();
    const ComposedPathMap = /* @__PURE__ */ new WeakMap();
    const eventToContextMap = /* @__PURE__ */ new WeakMap();
    const customElementToWrappedListeners = /* @__PURE__ */ new WeakMap();
    const shadowRootEventListenerMap = /* @__PURE__ */ new WeakMap();
    const customElementEventListenerMap = /* @__PURE__ */ new WeakMap();
    const getRootNodePatched$2 = _Node.prototype.getRootNode;
    assert.isFalse(String(getRootNodePatched$2).includes("[native code]"), "Node prototype must be patched before patching shadow root.");
    const InternalSlot = /* @__PURE__ */ new WeakMap();
    const { createDocumentFragment } = document;
    defineProperty2(_Node.prototype, KEY__SHADOW_RESOLVER2, {
      set(fn) {
        if (isUndefined2(fn))
          return;
        this[KEY__SHADOW_RESOLVER_PRIVATE] = fn;
        setNodeOwnerKey(this, fn.nodeKey);
      },
      get() {
        return this[KEY__SHADOW_RESOLVER_PRIVATE];
      },
      configurable: true,
      enumerable: true
    });
    if (isUndefined2(globalThis[KEY__NATIVE_GET_ELEMENT_BY_ID2])) {
      defineProperty2(globalThis, KEY__NATIVE_GET_ELEMENT_BY_ID2, {
        value: getElementById2,
        configurable: true
      });
    }
    if (isUndefined2(globalThis[KEY__NATIVE_QUERY_SELECTOR_ALL2])) {
      defineProperty2(globalThis, KEY__NATIVE_QUERY_SELECTOR_ALL2, {
        value: querySelectorAll2,
        configurable: true
      });
    }
    let uid = 0;
    const SyntheticShadowRootDescriptors = {
      constructor: {
        writable: true,
        configurable: true,
        value: SyntheticShadowRoot
      },
      toString: {
        writable: true,
        configurable: true,
        value() {
          return `[object ShadowRoot]`;
        }
      },
      synthetic: {
        writable: false,
        enumerable: false,
        configurable: false,
        value: true
      }
    };
    const ShadowRootDescriptors = {
      activeElement: {
        enumerable: true,
        configurable: true,
        get() {
          const host = getHost(this);
          const doc = getOwnerDocument(host);
          const activeElement = DocumentPrototypeActiveElement.call(doc);
          if (isNull2(activeElement)) {
            return activeElement;
          }
          if ((compareDocumentPosition.call(host, activeElement) & DOCUMENT_POSITION_CONTAINED_BY) === 0) {
            return null;
          }
          let node = activeElement;
          while (!isNodeOwnedBy(host, node)) {
            node = parentElementGetter.call(node);
          }
          if (isSlotElement(node)) {
            return null;
          }
          return node;
        }
      },
      delegatesFocus: {
        configurable: true,
        get() {
          return getInternalSlot(this).delegatesFocus;
        }
      },
      elementFromPoint: {
        writable: true,
        enumerable: true,
        configurable: true,
        value(left, top) {
          const host = getHost(this);
          const doc = getOwnerDocument(host);
          return fauxElementFromPoint(this, doc, left, top);
        }
      },
      elementsFromPoint: {
        writable: true,
        enumerable: true,
        configurable: true,
        value(left, top) {
          const host = getHost(this);
          const doc = getOwnerDocument(host);
          return fauxElementsFromPoint(this, doc, left, top);
        }
      },
      getSelection: {
        writable: true,
        enumerable: true,
        configurable: true,
        value() {
          throw new Error('Disallowed method "getSelection" on ShadowRoot.');
        }
      },
      host: {
        enumerable: true,
        configurable: true,
        get() {
          return getHost(this);
        }
      },
      mode: {
        configurable: true,
        get() {
          return getInternalSlot(this).mode;
        }
      },
      styleSheets: {
        enumerable: true,
        configurable: true,
        get() {
          throw new Error();
        }
      }
    };
    const eventToShadowRootMap = /* @__PURE__ */ new WeakMap();
    const NodePatchDescriptors = {
      insertBefore: {
        writable: true,
        enumerable: true,
        configurable: true,
        value(newChild, refChild) {
          insertBefore.call(getHost(this), newChild, refChild);
          return newChild;
        }
      },
      removeChild: {
        writable: true,
        enumerable: true,
        configurable: true,
        value(oldChild) {
          removeChild.call(getHost(this), oldChild);
          return oldChild;
        }
      },
      appendChild: {
        writable: true,
        enumerable: true,
        configurable: true,
        value(newChild) {
          appendChild.call(getHost(this), newChild);
          return newChild;
        }
      },
      replaceChild: {
        writable: true,
        enumerable: true,
        configurable: true,
        value(newChild, oldChild) {
          replaceChild.call(getHost(this), newChild, oldChild);
          return oldChild;
        }
      },
      addEventListener: {
        writable: true,
        enumerable: true,
        configurable: true,
        value(type, listener, options) {
          addShadowRootEventListener(this, type, listener);
        }
      },
      dispatchEvent: {
        writable: true,
        enumerable: true,
        configurable: true,
        value(evt) {
          eventToShadowRootMap.set(evt, this);
          return dispatchEvent.apply(getHost(this), arguments);
        }
      },
      removeEventListener: {
        writable: true,
        enumerable: true,
        configurable: true,
        value(type, listener, options) {
          removeShadowRootEventListener(this, type, listener);
        }
      },
      baseURI: {
        enumerable: true,
        configurable: true,
        get() {
          return getHost(this).baseURI;
        }
      },
      childNodes: {
        enumerable: true,
        configurable: true,
        get() {
          return createStaticNodeList(shadowRootChildNodes(this));
        }
      },
      cloneNode: {
        writable: true,
        enumerable: true,
        configurable: true,
        value() {
          throw new Error('Disallowed method "cloneNode" on ShadowRoot.');
        }
      },
      compareDocumentPosition: {
        writable: true,
        enumerable: true,
        configurable: true,
        value(otherNode) {
          const host = getHost(this);
          if (this === otherNode) {
            return 0;
          } else if (containsPatched.call(this, otherNode)) {
            return 20;
          } else if (compareDocumentPosition.call(host, otherNode) & DOCUMENT_POSITION_CONTAINED_BY) {
            return 37;
          } else {
            return 35;
          }
        }
      },
      contains: {
        writable: true,
        enumerable: true,
        configurable: true,
        value: containsPatched
      },
      firstChild: {
        enumerable: true,
        configurable: true,
        get() {
          const childNodes = getInternalChildNodes(this);
          return childNodes[0] || null;
        }
      },
      lastChild: {
        enumerable: true,
        configurable: true,
        get() {
          const childNodes = getInternalChildNodes(this);
          return childNodes[childNodes.length - 1] || null;
        }
      },
      hasChildNodes: {
        writable: true,
        enumerable: true,
        configurable: true,
        value() {
          const childNodes = getInternalChildNodes(this);
          return childNodes.length > 0;
        }
      },
      isConnected: {
        enumerable: true,
        configurable: true,
        get() {
          return isConnected.call(getHost(this));
        }
      },
      nextSibling: {
        enumerable: true,
        configurable: true,
        get() {
          return null;
        }
      },
      previousSibling: {
        enumerable: true,
        configurable: true,
        get() {
          return null;
        }
      },
      nodeName: {
        enumerable: true,
        configurable: true,
        get() {
          return "#document-fragment";
        }
      },
      nodeType: {
        enumerable: true,
        configurable: true,
        get() {
          return 11;
        }
      },
      nodeValue: {
        enumerable: true,
        configurable: true,
        get() {
          return null;
        }
      },
      ownerDocument: {
        enumerable: true,
        configurable: true,
        get() {
          return getHost(this).ownerDocument;
        }
      },
      parentElement: {
        enumerable: true,
        configurable: true,
        get() {
          return null;
        }
      },
      parentNode: {
        enumerable: true,
        configurable: true,
        get() {
          return null;
        }
      },
      textContent: {
        enumerable: true,
        configurable: true,
        get() {
          const childNodes = getInternalChildNodes(this);
          let textContent = "";
          for (let i2 = 0, len = childNodes.length; i2 < len; i2 += 1) {
            const currentNode = childNodes[i2];
            if (currentNode.nodeType !== COMMENT_NODE) {
              textContent += getTextContent(currentNode);
            }
          }
          return textContent;
        },
        set(v) {
          const host = getHost(this);
          textContextSetter.call(host, v);
        }
      },
      // Since the synthetic shadow root is a detached DocumentFragment, short-circuit the getRootNode behavior
      getRootNode: {
        writable: true,
        enumerable: true,
        configurable: true,
        value(options) {
          return isTrue2(options?.composed) ? getRootNodePatched$2.call(getHost(this), { composed: true }) : this;
        }
      }
    };
    const ElementPatchDescriptors = {
      innerHTML: {
        enumerable: true,
        configurable: true,
        get() {
          const childNodes = getInternalChildNodes(this);
          let innerHTML = "";
          for (let i2 = 0, len = childNodes.length; i2 < len; i2 += 1) {
            innerHTML += getOuterHTML(childNodes[i2]);
          }
          return innerHTML;
        },
        set(v) {
          const host = getHost(this);
          innerHTMLSetter.call(host, v);
        }
      }
    };
    const ParentNodePatchDescriptors = {
      childElementCount: {
        enumerable: true,
        configurable: true,
        get() {
          return this.children.length;
        }
      },
      children: {
        enumerable: true,
        configurable: true,
        get() {
          return createStaticHTMLCollection(ArrayFilter2.call(shadowRootChildNodes(this), (elm) => elm instanceof Element));
        }
      },
      firstElementChild: {
        enumerable: true,
        configurable: true,
        get() {
          return this.children[0] || null;
        }
      },
      lastElementChild: {
        enumerable: true,
        configurable: true,
        get() {
          const { children } = this;
          return children.item(children.length - 1) || null;
        }
      },
      // An accessor, unlike the other stubs, so the flag is read at call time (not at import) and the
      // setter preserves `root.getElementById = fn`. The flag exposes it as `undefined` so callers
      // that value-detect it fall back to `querySelector`; default OFF keeps the throwing stub.
      getElementById: {
        enumerable: true,
        configurable: true,
        get() {
          return lwcRuntimeFlags.ENABLE_SHADOW_ROOT_UNDEFINED_GET_ELEMENT_BY_ID ? void 0 : disallowedGetElementById;
        },
        set(value) {
          defineProperty2(this, "getElementById", {
            writable: true,
            enumerable: true,
            configurable: true,
            value
          });
        }
      },
      querySelector: {
        writable: true,
        enumerable: true,
        configurable: true,
        value(selectors) {
          return shadowRootQuerySelector(this, selectors);
        }
      },
      querySelectorAll: {
        writable: true,
        enumerable: true,
        configurable: true,
        value(selectors) {
          return createStaticNodeList(shadowRootQuerySelectorAll(this, selectors));
        }
      }
    };
    assign2(SyntheticShadowRootDescriptors, NodePatchDescriptors, ParentNodePatchDescriptors, ElementPatchDescriptors, ShadowRootDescriptors);
    SyntheticShadowRoot.prototype = create2(DocumentFragment.prototype, SyntheticShadowRootDescriptors);
    defineProperty2(SyntheticShadowRoot, Symbol.hasInstance, {
      value: function(object) {
        return isObject2(object) && !isNull2(object) && (isInstanceOfNativeShadowRoot(object) || getPrototypeOf2(object) === SyntheticShadowRoot.prototype);
      }
    });
    let skipGlobalPatching;
    Document.prototype.elementFromPoint = elemFromPoint;
    Document.prototype.elementsFromPoint = elemsFromPoint;
    defineProperty2(Document.prototype, "activeElement", {
      get() {
        let node = DocumentPrototypeActiveElement.call(this);
        if (isNull2(node)) {
          return node;
        }
        while (!isUndefined2(getNodeOwnerKey(node))) {
          node = parentElementGetter.call(node);
          if (isNull2(node)) {
            return null;
          }
        }
        if (node.tagName === "HTML") {
          node = this.body;
        }
        return node;
      },
      enumerable: true,
      configurable: true
    });
    defineProperty2(Document.prototype, "getElementById", {
      value() {
        const elm = getElementById2.apply(this, ArraySlice2.call(arguments));
        if (isNull2(elm)) {
          return null;
        }
        return isUndefined2(getNodeOwnerKey(elm)) || isGlobalPatchingSkipped(elm) ? elm : null;
      },
      writable: true,
      enumerable: true,
      configurable: true
    });
    defineProperty2(Document.prototype, "querySelector", {
      value() {
        const elements = arrayFromCollection(querySelectorAll2.apply(this, ArraySlice2.call(arguments)));
        const filtered = ArrayFind.call(
          elements,
          // Note: we deviate from native shadow here, but are not fixing
          // due to backwards compat: https://github.com/salesforce/lwc/pull/3103
          (elm) => isUndefined2(getNodeOwnerKey(elm)) || isGlobalPatchingSkipped(elm)
        );
        return !isUndefined2(filtered) ? filtered : null;
      },
      writable: true,
      enumerable: true,
      configurable: true
    });
    defineProperty2(Document.prototype, "querySelectorAll", {
      value() {
        const elements = arrayFromCollection(querySelectorAll2.apply(this, ArraySlice2.call(arguments)));
        const filtered = ArrayFilter2.call(
          elements,
          // Note: we deviate from native shadow here, but are not fixing
          // due to backwards compat: https://github.com/salesforce/lwc/pull/3103
          (elm) => isUndefined2(getNodeOwnerKey(elm)) || isGlobalPatchingSkipped(elm)
        );
        return createStaticNodeList(filtered);
      },
      writable: true,
      enumerable: true,
      configurable: true
    });
    defineProperty2(Document.prototype, "getElementsByClassName", {
      value() {
        const elements = arrayFromCollection(getElementsByClassName.apply(this, ArraySlice2.call(arguments)));
        const filtered = ArrayFilter2.call(
          elements,
          // Note: we deviate from native shadow here, but are not fixing
          // due to backwards compat: https://github.com/salesforce/lwc/pull/3103
          (elm) => isUndefined2(getNodeOwnerKey(elm)) || isGlobalPatchingSkipped(elm)
        );
        return createStaticHTMLCollection(filtered);
      },
      writable: true,
      enumerable: true,
      configurable: true
    });
    defineProperty2(Document.prototype, "getElementsByTagName", {
      value() {
        const elements = arrayFromCollection(getElementsByTagName.apply(this, ArraySlice2.call(arguments)));
        const filtered = ArrayFilter2.call(
          elements,
          // Note: we deviate from native shadow here, but are not fixing
          // due to backwards compat: https://github.com/salesforce/lwc/pull/3103
          (elm) => isUndefined2(getNodeOwnerKey(elm)) || isGlobalPatchingSkipped(elm)
        );
        return createStaticHTMLCollection(filtered);
      },
      writable: true,
      enumerable: true,
      configurable: true
    });
    defineProperty2(Document.prototype, "getElementsByTagNameNS", {
      value() {
        const elements = arrayFromCollection(getElementsByTagNameNS.apply(this, ArraySlice2.call(arguments)));
        const filtered = ArrayFilter2.call(
          elements,
          // Note: we deviate from native shadow here, but are not fixing
          // due to backwards compat: https://github.com/salesforce/lwc/pull/3103
          (elm) => isUndefined2(getNodeOwnerKey(elm)) || isGlobalPatchingSkipped(elm)
        );
        return createStaticHTMLCollection(filtered);
      },
      writable: true,
      enumerable: true,
      configurable: true
    });
    defineProperty2(
      // In Firefox v57 and lower, getElementsByName is defined on HTMLDocument.prototype
      getOwnPropertyDescriptor2(HTMLDocument.prototype, "getElementsByName") ? HTMLDocument.prototype : Document.prototype,
      "getElementsByName",
      {
        value() {
          const elements = arrayFromCollection(getElementsByName.apply(this, ArraySlice2.call(arguments)));
          const filtered = ArrayFilter2.call(
            elements,
            // Note: we deviate from native shadow here, but are not fixing
            // due to backwards compat: https://github.com/salesforce/lwc/pull/3103
            (elm) => isUndefined2(getNodeOwnerKey(elm)) || isGlobalPatchingSkipped(elm)
          );
          return createStaticNodeList(filtered);
        },
        writable: true,
        enumerable: true,
        configurable: true
      }
    );
    Object.defineProperty(window, "ShadowRoot", {
      value: SyntheticShadowRoot,
      configurable: true,
      writable: true
    });
    if (isFunction2(nativeShadowRootInnerHTMLDescriptor?.set) && !isLocked(NativeShadowRoot.prototype, "innerHTML")) {
      const nativeInnerHTMLSetter = nativeShadowRootInnerHTMLDescriptor.set;
      defineProperty2(NativeShadowRoot.prototype, "innerHTML", {
        ...nativeShadowRootInnerHTMLDescriptor,
        configurable: false,
        set(value) {
          nativeInnerHTMLSetter.call(this, maybeSanitize(value));
        }
      });
    }
    if (isFunction2(nativeShadowRootSetHTMLUnsafe) && !isLocked(NativeShadowRoot.prototype, "setHTMLUnsafe")) {
      defineProperty2(NativeShadowRoot.prototype, "setHTMLUnsafe", {
        writable: false,
        enumerable: true,
        configurable: false,
        value(html) {
          return nativeShadowRootSetHTMLUnsafe.call(this, maybeSanitize(html));
        }
      });
    }
    const CustomEventConstructor = CustomEvent;
    PatchedCustomEvent.prototype = CustomEventConstructor.prototype;
    window.CustomEvent = PatchedCustomEvent;
    if (typeof ClipboardEvent !== "undefined") {
      const isComposedType = assign2(create2(null), {
        copy: 1,
        cut: 1,
        paste: 1
      });
      defineProperties2(ClipboardEvent.prototype, {
        composed: {
          get() {
            const { type } = this;
            return isComposedType[type] === 1;
          },
          configurable: true,
          enumerable: true
        }
      });
    }
    const OriginalMutationObserver = MutationObserver;
    const { disconnect: originalDisconnect, observe: originalObserve, takeRecords: originalTakeRecords } = OriginalMutationObserver.prototype;
    const wrapperLookupField = "$$lwcObserverCallbackWrapper$$";
    const observerLookupField = "$$lwcNodeObservers$$";
    const observerToNodesMap = /* @__PURE__ */ new WeakMap();
    PatchedMutationObserver.prototype = OriginalMutationObserver.prototype;
    PatchedMutationObserver.prototype.disconnect = patchedDisconnect;
    PatchedMutationObserver.prototype.observe = patchedObserve;
    PatchedMutationObserver.prototype.takeRecords = patchedTakeRecords;
    defineProperty2(window, "MutationObserver", {
      value: PatchedMutationObserver,
      configurable: true,
      writable: true
    });
    const getRootNodePatched$1 = _Node.prototype.getRootNode;
    assert.isFalse(String(getRootNodePatched$1).includes("[native code]"), "Node prototype must be patched before event target.");
    defineProperties2(eventTargetPrototype, {
      addEventListener: {
        value: patchedAddEventListener,
        enumerable: true,
        writable: true,
        configurable: true
      },
      removeEventListener: {
        value: patchedRemoveEventListener,
        enumerable: true,
        writable: true,
        configurable: true
      }
    });
    defineProperties2(Event.prototype, {
      target: {
        get: patchedTargetGetter,
        enumerable: true,
        configurable: true
      },
      currentTarget: {
        get: patchedCurrentTargetGetter,
        enumerable: true,
        configurable: true
      },
      composedPath: {
        value: patchedComposedPathValue,
        writable: true,
        enumerable: true,
        configurable: true
      },
      // Non-standard but widely supported for backwards-compatibility
      srcElement: {
        get: patchedTargetGetter,
        enumerable: true,
        configurable: true
      },
      // Non-standard but implemented in Chrome and continues to exist for backwards-compatibility
      // https://source.chromium.org/chromium/chromium/src/+/master:third_party/blink/renderer/core/dom/events/event.idl;l=58?q=event.idl&ss=chromium
      path: {
        get: patchedComposedPathValue,
        enumerable: true,
        configurable: true
      }
    });
    retargetRelatedTarget(FocusEvent);
    retargetRelatedTarget(MouseEvent);
    const assignedSlotGetter = hasOwnProperty2.call(Text.prototype, "assignedSlot") ? getOwnPropertyDescriptor2(Text.prototype, "assignedSlot").get : () => null;
    let observer;
    const observerConfig = { childList: true };
    const SlotChangeKey = /* @__PURE__ */ new WeakMap();
    defineProperties2(HTMLSlotElement.prototype, {
      addEventListener: {
        value(type, listener, options) {
          HTMLElement.prototype.addEventListener.call(this, type, listener, options);
          if (type === "slotchange" && !SlotChangeKey.get(this)) {
            SlotChangeKey.set(this, true);
            if (!observer) {
              observer = initSlotObserver();
            }
            MutationObserverObserve.call(observer, this, observerConfig);
          }
        },
        writable: true,
        enumerable: true,
        configurable: true
      },
      assignedElements: {
        value(options) {
          if (isNodeShadowed(this)) {
            const flatten = !isUndefined2(options) && isTrue2(options.flatten);
            const nodes = flatten ? getFilteredSlotFlattenNodes(this) : getFilteredSlotAssignedNodes(this);
            return ArrayFilter2.call(nodes, (node) => node instanceof Element);
          } else {
            return assignedElements.apply(this, ArraySlice2.call(arguments));
          }
        },
        writable: true,
        enumerable: true,
        configurable: true
      },
      assignedNodes: {
        value(options) {
          if (isNodeShadowed(this)) {
            const flatten = !isUndefined2(options) && isTrue2(options.flatten);
            return flatten ? getFilteredSlotFlattenNodes(this) : getFilteredSlotAssignedNodes(this);
          } else {
            return assignedNodes.apply(this, ArraySlice2.call(arguments));
          }
        },
        writable: true,
        enumerable: true,
        configurable: true
      },
      name: {
        get() {
          const name = getAttribute.call(this, "name");
          return isNull2(name) ? "" : name;
        },
        set(value) {
          setAttribute.call(this, "name", value);
        },
        enumerable: true,
        configurable: true
      },
      childNodes: {
        get() {
          if (isNodeShadowed(this)) {
            const owner = getNodeOwner(this);
            const childNodes = isNull2(owner) ? [] : getAllMatches(owner, getFilteredChildNodes(this));
            return createStaticNodeList(childNodes);
          }
          return childNodesGetter.call(this);
        },
        enumerable: true,
        configurable: true
      }
    });
    defineProperties2(Text.prototype, {
      assignedSlot: {
        get: assignedSlotGetterPatched,
        enumerable: true,
        configurable: true
      }
    });
    const nativeAttachShadowErrorMessage = (() => {
      const el = document.createElement("div");
      el.attachShadow({ mode: "open" });
      try {
        el.attachShadow({ mode: "open" });
      } catch ({ message }) {
        return message;
      }
      return "";
    })();
    defineProperties2(Element.prototype, {
      innerHTML: {
        get() {
          if (isNodeShadowed(this) || isSyntheticShadowHost(this)) {
            return innerHTMLGetterPatched.call(this);
          }
          return innerHTMLGetter.call(this);
        },
        set(v) {
          innerHTMLSetter.call(this, v);
        },
        enumerable: true,
        configurable: true
      },
      outerHTML: {
        get() {
          if (isNodeShadowed(this) || isSyntheticShadowHost(this)) {
            return outerHTMLGetterPatched.call(this);
          }
          return outerHTMLGetter.call(this);
        },
        set(v) {
          outerHTMLSetter.call(this, v);
        },
        enumerable: true,
        configurable: true
      },
      attachShadow: {
        value: attachShadowPatched,
        enumerable: true,
        writable: true,
        configurable: true
      },
      shadowRoot: {
        get: shadowRootGetterPatched,
        enumerable: true,
        configurable: true
      },
      // patched in HTMLElement if exists (IE11 is the one off here)
      children: {
        get() {
          if (hasMountedChildren(this)) {
            return childrenGetterPatched.call(this);
          }
          return childrenGetter.call(this);
        },
        enumerable: true,
        configurable: true
      },
      childElementCount: {
        get() {
          if (hasMountedChildren(this)) {
            return childElementCountGetterPatched.call(this);
          }
          return childElementCountGetter.call(this);
        },
        enumerable: true,
        configurable: true
      },
      firstElementChild: {
        get() {
          if (hasMountedChildren(this)) {
            return firstElementChildGetterPatched.call(this);
          }
          return firstElementChildGetter.call(this);
        },
        enumerable: true,
        configurable: true
      },
      lastElementChild: {
        get() {
          if (hasMountedChildren(this)) {
            return lastElementChildGetterPatched.call(this);
          }
          return lastElementChildGetter.call(this);
        },
        enumerable: true,
        configurable: true
      },
      assignedSlot: {
        get: assignedSlotGetterPatched,
        enumerable: true,
        configurable: true
      }
    });
    if (hasOwnProperty2.call(HTMLElement.prototype, "innerHTML")) {
      defineProperty2(HTMLElement.prototype, "innerHTML", getOwnPropertyDescriptor2(Element.prototype, "innerHTML"));
    }
    if (hasOwnProperty2.call(HTMLElement.prototype, "outerHTML")) {
      defineProperty2(HTMLElement.prototype, "outerHTML", getOwnPropertyDescriptor2(Element.prototype, "outerHTML"));
    }
    if (hasOwnProperty2.call(HTMLElement.prototype, "children")) {
      defineProperty2(HTMLElement.prototype, "children", getOwnPropertyDescriptor2(Element.prototype, "children"));
    }
    defineProperties2(Element.prototype, {
      querySelector: {
        value: querySelectorPatched,
        writable: true,
        enumerable: true,
        configurable: true
      },
      querySelectorAll: {
        value() {
          const nodeList = arrayFromCollection(querySelectorAll$1.apply(this, ArraySlice2.call(arguments)));
          const filteredResults = getFilteredArrayOfNodes(this, nodeList);
          return createStaticNodeList(filteredResults);
        },
        writable: true,
        enumerable: true,
        configurable: true
      }
    });
    if (true) {
      defineProperties2(Element.prototype, {
        getElementsByClassName: {
          value() {
            const elements = arrayFromCollection(getElementsByClassName$1.apply(this, ArraySlice2.call(arguments)));
            return createStaticHTMLCollection(getNonPatchedFilteredArrayOfNodes(this, elements));
          },
          writable: true,
          enumerable: true,
          configurable: true
        },
        getElementsByTagName: {
          value() {
            const elements = arrayFromCollection(getElementsByTagName$1.apply(this, ArraySlice2.call(arguments)));
            return createStaticHTMLCollection(getNonPatchedFilteredArrayOfNodes(this, elements));
          },
          writable: true,
          enumerable: true,
          configurable: true
        },
        getElementsByTagNameNS: {
          value() {
            const elements = arrayFromCollection(getElementsByTagNameNS$1.apply(this, ArraySlice2.call(arguments)));
            return createStaticHTMLCollection(getNonPatchedFilteredArrayOfNodes(this, elements));
          },
          writable: true,
          enumerable: true,
          configurable: true
        }
      });
    }
    if (hasOwnProperty2.call(HTMLElement.prototype, "getElementsByClassName")) {
      defineProperty2(HTMLElement.prototype, "getElementsByClassName", getOwnPropertyDescriptor2(Element.prototype, "getElementsByClassName"));
    }
    const getRootNodePatched = _Node.prototype.getRootNode;
    assert.isFalse(String(getRootNodePatched).includes("[native code]"), "Node prototype must be patched before patching focus.");
    const FocusableSelector = `
    [contenteditable],
    [tabindex],
    a[href],
    area[href],
    audio[controls],
    button,
    iframe,
    input,
    select,
    textarea,
    video[controls]
`;
    const formElementTagNames = /* @__PURE__ */ new Set(["BUTTON", "INPUT", "SELECT", "TEXTAREA"]);
    const DidAddMouseEventListeners = /* @__PURE__ */ new WeakMap();
    let letBrowserHandleFocus = false;
    const { blur, focus } = HTMLElement.prototype;
    defineProperties2(HTMLElement.prototype, {
      tabIndex: {
        get() {
          if (isSyntheticShadowHost(this)) {
            return tabIndexGetterPatched.call(this);
          }
          return tabIndexGetter.call(this);
        },
        set(v) {
          if (isSyntheticShadowHost(this)) {
            return tabIndexSetterPatched.call(this, v);
          }
          return tabIndexSetter.call(this, v);
        },
        enumerable: true,
        configurable: true
      },
      blur: {
        value() {
          if (isSyntheticShadowHost(this)) {
            return blurPatched.call(this);
          }
          blur.call(this);
        },
        enumerable: true,
        writable: true,
        configurable: true
      },
      focus: {
        value() {
          focusPatched.apply(this, arguments);
        },
        enumerable: true,
        writable: true,
        configurable: true
      }
    });
    if (innerTextGetter !== null && innerTextSetter !== null) {
      defineProperty2(HTMLElement.prototype, "innerText", {
        get() {
          return innerTextGetter.call(this);
        },
        set(v) {
          innerTextSetter.call(this, v);
        },
        enumerable: true,
        configurable: true
      });
    }
    if (outerTextGetter !== null && outerTextSetter !== null) {
      defineProperty2(HTMLElement.prototype, "outerText", {
        get() {
          return outerTextGetter.call(this);
        },
        set(v) {
          outerTextSetter.call(this, v);
        },
        enumerable: true,
        configurable: true
      });
    }
    defineProperty2(Element.prototype, KEY__SHADOW_TOKEN2, {
      set(shadowToken) {
        const oldShadowToken = this[KEY__SHADOW_TOKEN_PRIVATE];
        if (!isUndefined2(oldShadowToken) && oldShadowToken !== shadowToken) {
          removeAttribute.call(this, oldShadowToken);
        }
        if (!isUndefined2(shadowToken)) {
          setAttribute.call(this, shadowToken, "");
        }
        this[KEY__SHADOW_TOKEN_PRIVATE] = shadowToken;
      },
      get() {
        return this[KEY__SHADOW_TOKEN_PRIVATE];
      },
      configurable: true
    });
    defineProperty2(Element.prototype, KEY__SHADOW_STATIC2, {
      set(v) {
        if (v) {
          const fn = this[KEY__SHADOW_RESOLVER2];
          recursivelySetShadowResolver(this, fn);
        }
        this[KEY__SHADOW_STATIC_PRIVATE] = v;
      },
      get() {
        return this[KEY__SHADOW_STATIC_PRIVATE];
      },
      configurable: true
    });
    const DomManualPrivateKey = "$$DomManualKey$$";
    const DocumentResolverFn = function() {
    };
    let portalObserver;
    const portalObserverConfig = {
      childList: true
    };
    defineProperty2(Element.prototype, "$domManual$", {
      set(v) {
        this[DomManualPrivateKey] = v;
        if (isTrue2(v)) {
          markElementAsPortal(this);
        }
      },
      get() {
        return this[DomManualPrivateKey];
      },
      configurable: true
    });
  }
  var assert;

  // ../../node_modules/.pnpm/@lwc+engine-dom@9.7.1/node_modules/@lwc/engine-dom/dist/index.js
  function invariant(value, msg) {
    if (!value) {
      throw new Error(`Invariant Violation: ${msg}`);
    }
  }
  function isTrue$1(value, msg) {
    if (!value) {
      throw new Error(`Assert Violation: ${msg}`);
    }
  }
  function isFalse$1(value, msg) {
    if (value) {
      throw new Error(`Assert Violation: ${msg}`);
    }
  }
  function fail(msg) {
    throw new Error(msg);
  }
  var assert2 = /* @__PURE__ */ Object.freeze({
    __proto__: null,
    fail,
    invariant,
    isFalse: isFalse$1,
    isTrue: isTrue$1
  });
  var {
    /** Detached {@linkcode Object.assign}; see {@link https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/assign MDN Reference}. */
    assign,
    /** Detached {@linkcode Object.create}; see {@link https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/create MDN Reference}. */
    create,
    /** Detached {@linkcode Object.defineProperties}; see {@link https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/defineProperties MDN Reference}. */
    defineProperties,
    /** Detached {@linkcode Object.defineProperty}; see {@link https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/defineProperty MDN Reference}. */
    defineProperty,
    /** Detached {@linkcode Object.entries}; see {@link https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/entries MDN Reference}. */
    entries,
    /** Detached {@linkcode Object.freeze}; see {@link https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/freeze MDN Reference}. */
    freeze,
    /** Detached {@linkcode Object.getOwnPropertyDescriptor}; see {@link https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/getOwnPropertyDescriptor MDN Reference}. */
    getOwnPropertyDescriptor: getOwnPropertyDescriptor$1,
    /** Detached {@linkcode Object.getOwnPropertyDescriptors}; see {@link https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/getOwnPropertyDescriptors MDN Reference}. */
    getOwnPropertyDescriptors,
    /** Detached {@linkcode Object.getOwnPropertyNames}; see {@link https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/getOwnPropertyNames MDN Reference}. */
    getOwnPropertyNames: getOwnPropertyNames$1,
    /** Detached {@linkcode Object.getOwnPropertySymbols}; see {@link https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/getOwnPropertySymbols MDN Reference}. */
    getOwnPropertySymbols: getOwnPropertySymbols$1,
    /** Detached {@linkcode Object.getPrototypeOf}; see {@link https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/getPrototypeOf MDN Reference}. */
    getPrototypeOf: getPrototypeOf$1,
    /** Detached {@linkcode Object.hasOwnProperty}; see {@link https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/hasOwnProperty MDN Reference}. */
    hasOwnProperty: hasOwnProperty$1,
    /** Detached {@linkcode Object.isFrozen}; see {@link https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/isFrozen MDN Reference}. */
    isFrozen,
    /** Detached {@linkcode Object.keys}; see {@link https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/keys MDN Reference}. */
    keys,
    /** Detached {@linkcode Object.seal}; see {@link https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/seal MDN Reference}. */
    seal,
    /** Detached {@linkcode Object.setPrototypeOf}; see {@link https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/setPrototypeOf MDN Reference}. */
    setPrototypeOf
  } = Object;
  var {
    /** Detached {@linkcode Array.isArray}; see {@link https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/isArray MDN Reference}. */
    isArray: isArray$1,
    /** Detached {@linkcode Array.from}; see {@link https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/from MDN Reference}. */
    from: ArrayFrom
  } = Array;
  var {
    copyWithin: ArrayCopyWithin,
    every: ArrayEvery,
    fill: ArrayFill,
    filter: ArrayFilter,
    indexOf: ArrayIndexOf,
    join: ArrayJoin,
    map: ArrayMap,
    pop: ArrayPop,
    push: ArrayPush$1,
    reverse: ArrayReverse,
    shift: ArrayShift,
    slice: ArraySlice,
    some: ArraySome,
    sort: ArraySort,
    splice: ArraySplice,
    unshift: ArrayUnshift,
    forEach
    // Weird anomaly!
  } = Array.prototype;
  var { fromCharCode: StringFromCharCode } = String;
  var { charAt: StringCharAt, charCodeAt: StringCharCodeAt, replace: StringReplace, split: StringSplit, slice: StringSlice, toLowerCase: StringToLowerCase, trim: StringTrim } = String.prototype;
  function isUndefined$1(obj) {
    return obj === void 0;
  }
  function isNull(obj) {
    return obj === null;
  }
  function isTrue(obj) {
    return obj === true;
  }
  function isFalse(obj) {
    return obj === false;
  }
  function isFunction$1(obj) {
    return typeof obj === "function";
  }
  function isObject(obj) {
    return typeof obj === "object";
  }
  function isString(obj) {
    return typeof obj === "string";
  }
  function noop() {
  }
  var OtS = {}.toString;
  function toString(obj) {
    if (obj?.toString) {
      if (isArray$1(obj)) {
        return ArrayJoin.call(ArrayMap.call(obj, toString), ",");
      }
      return obj.toString();
    } else if (typeof obj === "object") {
      return OtS.call(obj);
    } else {
      return String(obj);
    }
  }
  function getPropertyDescriptor(o, p) {
    do {
      const d2 = getOwnPropertyDescriptor$1(o, p);
      if (!isUndefined$1(d2)) {
        return d2;
      }
      o = getPrototypeOf$1(o);
    } while (o !== null);
  }
  var allVersions = [
    58,
    59,
    60,
    61,
    62,
    63,
    64,
    65,
    66
  ];
  var LOWEST_API_VERSION = allVersions[0];
  function minApiVersion(apiVersionFeature) {
    switch (apiVersionFeature) {
      case 0:
      case 1:
        return 59;
      case 3:
      case 4:
      case 5:
      case 2:
        return 60;
      case 7:
      case 6:
        return 61;
      case 8:
      case 9:
      case 10:
        return 62;
      case 11:
        return 66;
    }
  }
  function isAPIFeatureEnabled(apiVersionFeature, apiVersion) {
    return apiVersion >= minApiVersion(apiVersionFeature);
  }
  var AriaPropertyNames = [
    "ariaActiveDescendant",
    "ariaAtomic",
    "ariaAutoComplete",
    "ariaBusy",
    "ariaChecked",
    "ariaColCount",
    "ariaColIndex",
    "ariaColIndexText",
    "ariaColSpan",
    "ariaControls",
    "ariaCurrent",
    "ariaDescribedBy",
    "ariaDescription",
    "ariaDetails",
    "ariaDisabled",
    "ariaErrorMessage",
    "ariaExpanded",
    "ariaFlowTo",
    "ariaHasPopup",
    "ariaHidden",
    "ariaInvalid",
    "ariaKeyShortcuts",
    "ariaLabel",
    "ariaLabelledBy",
    "ariaLevel",
    "ariaLive",
    "ariaModal",
    "ariaMultiLine",
    "ariaMultiSelectable",
    "ariaOrientation",
    "ariaOwns",
    "ariaPlaceholder",
    "ariaPosInSet",
    "ariaPressed",
    "ariaReadOnly",
    "ariaRelevant",
    "ariaRequired",
    "ariaRoleDescription",
    "ariaRowCount",
    "ariaRowIndex",
    "ariaRowIndexText",
    "ariaRowSpan",
    "ariaSelected",
    "ariaSetSize",
    "ariaSort",
    "ariaValueMax",
    "ariaValueMin",
    "ariaValueNow",
    "ariaValueText",
    "ariaBrailleLabel",
    "ariaBrailleRoleDescription",
    "role"
  ];
  var { AriaAttrNameToPropNameMap, AriaPropNameToAttrNameMap } = /* @__PURE__ */ (() => {
    const AriaAttrNameToPropNameMap2 = create(null);
    const AriaPropNameToAttrNameMap2 = create(null);
    forEach.call(AriaPropertyNames, (propName) => {
      const attrName = StringToLowerCase.call(StringReplace.call(propName, /^aria/, () => "aria-"));
      AriaAttrNameToPropNameMap2[attrName] = propName;
      AriaPropNameToAttrNameMap2[propName] = attrName;
    });
    return { AriaAttrNameToPropNameMap: AriaAttrNameToPropNameMap2, AriaPropNameToAttrNameMap: AriaPropNameToAttrNameMap2 };
  })();
  var ID_REFERENCING_ATTRIBUTES_SET = /* @__PURE__ */ new Set([
    "aria-activedescendant",
    "aria-controls",
    "aria-describedby",
    "aria-details",
    "aria-errormessage",
    "aria-flowto",
    "aria-labelledby",
    "aria-owns",
    "for",
    "popovertarget"
  ]);
  var ContextEventName = "lightning:context-request";
  var trustedContext;
  var contextKeys;
  function getContextKeys() {
    return contextKeys;
  }
  function isTrustedContext(target) {
    if (!trustedContext) {
      return true;
    }
    return trustedContext.has(target);
  }
  var KEY__SHADOW_RESOLVER = "$shadowResolver$";
  var KEY__SHADOW_STATIC = "$shadowStaticNode$";
  var KEY__SHADOW_TOKEN = "$shadowToken$";
  var KEY__SYNTHETIC_MODE = "$$lwc-synthetic-mode";
  var KEY__SCOPED_CSS = "$scoped$";
  var KEY__NATIVE_ONLY_CSS = "$nativeOnly$";
  var KEY__NATIVE_GET_ELEMENT_BY_ID = "$nativeGetElementById$";
  var KEY__NATIVE_QUERY_SELECTOR_ALL = "$nativeQuerySelectorAll$";
  var XML_NAMESPACE = "http://www.w3.org/XML/1998/namespace";
  var SVG_NAMESPACE = "http://www.w3.org/2000/svg";
  var XLINK_NAMESPACE = "http://www.w3.org/1999/xlink";
  var CAMEL_REGEX = /-([a-z])/g;
  var SPECIAL_PROPERTY_ATTRIBUTE_MAPPING = /* @__PURE__ */ new Map([
    ["accessKey", "accesskey"],
    ["readOnly", "readonly"],
    ["tabIndex", "tabindex"],
    ["bgColor", "bgcolor"],
    ["colSpan", "colspan"],
    ["rowSpan", "rowspan"],
    ["contentEditable", "contenteditable"],
    ["crossOrigin", "crossorigin"],
    ["dateTime", "datetime"],
    ["formAction", "formaction"],
    ["isMap", "ismap"],
    ["maxLength", "maxlength"],
    ["minLength", "minlength"],
    ["noValidate", "novalidate"],
    ["useMap", "usemap"],
    ["htmlFor", "for"]
  ]);
  var REFLECTIVE_GLOBAL_PROPERTY_SET = /* @__PURE__ */ new Set([
    "accessKey",
    "dir",
    "draggable",
    "hidden",
    "id",
    "lang",
    "spellcheck",
    "tabIndex",
    "title"
  ]);
  var CACHED_PROPERTY_ATTRIBUTE_MAPPING = /* @__PURE__ */ new Map();
  function htmlPropertyToAttribute(propName) {
    const ariaAttributeName = AriaPropNameToAttrNameMap[propName];
    if (!isUndefined$1(ariaAttributeName)) {
      return ariaAttributeName;
    }
    const specialAttributeName = SPECIAL_PROPERTY_ATTRIBUTE_MAPPING.get(propName);
    if (!isUndefined$1(specialAttributeName)) {
      return specialAttributeName;
    }
    const cachedAttributeName = CACHED_PROPERTY_ATTRIBUTE_MAPPING.get(propName);
    if (!isUndefined$1(cachedAttributeName)) {
      return cachedAttributeName;
    }
    let attributeName = "";
    for (let i2 = 0, len = propName.length; i2 < len; i2++) {
      const code = StringCharCodeAt.call(propName, i2);
      if (code >= 65 && // "A"
      code <= 90) {
        attributeName += "-" + StringFromCharCode(code + 32);
      } else {
        attributeName += StringFromCharCode(code);
      }
    }
    CACHED_PROPERTY_ATTRIBUTE_MAPPING.set(propName, attributeName);
    return attributeName;
  }
  var CACHED_KEBAB_CAMEL_MAPPING = /* @__PURE__ */ new Map();
  function kebabCaseToCamelCase(attrName) {
    let result = CACHED_KEBAB_CAMEL_MAPPING.get(attrName);
    if (isUndefined$1(result)) {
      result = StringReplace.call(attrName, CAMEL_REGEX, (g) => g[1].toUpperCase());
      CACHED_KEBAB_CAMEL_MAPPING.set(attrName, result);
    }
    return result;
  }
  function normalizeClass(value) {
    if (isUndefined$1(value) || isNull(value)) {
      return void 0;
    }
    let res = "";
    if (isString(value)) {
      res = value;
    } else if (isArray$1(value)) {
      for (let i2 = 0; i2 < value.length; i2++) {
        const normalized = normalizeClass(value[i2]);
        if (normalized) {
          res += normalized + " ";
        }
      }
    } else if (isObject(value) && !isNull(value)) {
      const _keys = keys(value);
      for (let i2 = 0; i2 < _keys.length; i2 += 1) {
        const key = _keys[i2];
        if (value[key]) {
          res += key + " ";
        }
      }
    }
    return StringTrim.call(res);
  }
  var hooksAreSet = false;
  var sanitizeHtmlContentImpl = () => {
    throw new Error("sanitizeHtmlContent hook must be implemented.");
  };
  var sanitizeHtmlContent = (value) => {
    return sanitizeHtmlContentImpl(value);
  };
  function maybeSanitizeHtmlContent(value) {
    return hooksAreSet ? sanitizeHtmlContentImpl(value) : value;
  }
  function flattenStylesheets(stylesheets) {
    const list = [];
    for (const stylesheet12 of stylesheets) {
      if (!isArray$1(stylesheet12)) {
        list.push(stylesheet12);
      } else {
        list.push(...flattenStylesheets(stylesheet12));
      }
    }
    return list;
  }
  var trustedSignals;
  function isTrustedSignal(target) {
    if (!trustedSignals) {
      return false;
    }
    return trustedSignals.has(target);
  }
  if (!globalThis.lwcRuntimeFlags) {
    Object.defineProperty(globalThis, "lwcRuntimeFlags", { value: create(null) });
  }
  var flags = globalThis.lwcRuntimeFlags;
  var onReportingEnabledCallbacks = [];
  var currentDispatcher$1 = noop;
  var enabled$1 = false;
  function onReportingEnabled(callback) {
    if (enabled$1) {
      callback();
    } else {
      onReportingEnabledCallbacks.push(callback);
    }
  }
  function report(reportingEventId, payload) {
    if (enabled$1) {
      currentDispatcher$1(reportingEventId, payload);
    }
  }
  function isReportingEnabled() {
    return enabled$1;
  }
  function getComponentTag(vm) {
    return `<${StringToLowerCase.call(vm.tagName)}>`;
  }
  function getComponentStack(vm) {
    const stack = [];
    let prefix = "";
    while (!isNull(vm.owner)) {
      ArrayPush$1.call(stack, prefix + getComponentTag(vm));
      vm = vm.owner;
      prefix += "	";
    }
    return ArrayJoin.call(stack, "\n");
  }
  function getErrorComponentStack(vm) {
    const wcStack = [];
    let currentVm = vm;
    while (!isNull(currentVm)) {
      ArrayPush$1.call(wcStack, getComponentTag(currentVm));
      currentVm = currentVm.owner;
    }
    return wcStack.reverse().join("\n	");
  }
  function addErrorComponentStack(vm, error) {
    if (!isFrozen(error) && isUndefined$1(error.wcStack)) {
      const wcStack = getErrorComponentStack(vm);
      defineProperty(error, "wcStack", {
        get() {
          return wcStack;
        }
      });
    }
  }
  var alreadyLoggedMessages = /* @__PURE__ */ new Set();
  if (false) {
    window.__lwcResetAlreadyLoggedMessages = () => {
      alreadyLoggedMessages.clear();
    };
  }
  function log(method, message, vm, once) {
    let msg = `[LWC ${method}]: ${message}`;
    if (!isUndefined$1(vm)) {
      msg = `${msg}
${getComponentStack(vm)}`;
    }
    if (once) {
      if (alreadyLoggedMessages.has(msg)) {
        return;
      }
      alreadyLoggedMessages.add(msg);
    }
    if (false) {
      console[method](msg);
      return;
    }
    try {
      throw new Error(msg);
    } catch (e) {
      console[method](e);
    }
  }
  function logError(message, vm) {
    log("error", message, vm, false);
  }
  function logWarnOnce(message, vm) {
    log("warn", message, vm, true);
  }
  var nextTickCallbackQueue = [];
  var SPACE_CHAR = 32;
  var EmptyObject = seal(create(null));
  var EmptyArray = seal([]);
  function flushCallbackQueue() {
    if (false) {
      if (nextTickCallbackQueue.length === 0) {
        throw new Error(`Internal Error: If callbackQueue is scheduled, it is because there must be at least one callback on this pending queue.`);
      }
    }
    const callbacks = nextTickCallbackQueue;
    nextTickCallbackQueue = [];
    for (let i2 = 0, len = callbacks.length; i2 < len; i2 += 1) {
      callbacks[i2]();
    }
  }
  function addCallbackToNextTick(callback) {
    if (false) {
      if (!isFunction$1(callback)) {
        throw new Error(`Internal Error: addCallbackToNextTick() can only accept a function callback`);
      }
    }
    if (nextTickCallbackQueue.length === 0) {
      Promise.resolve().then(flushCallbackQueue);
    }
    ArrayPush$1.call(nextTickCallbackQueue, callback);
  }
  function shouldBeFormAssociated(Ctor) {
    const ctorFormAssociated = Boolean(Ctor.formAssociated);
    const apiVersion = getComponentAPIVersion(Ctor);
    const apiFeatureEnabled = isAPIFeatureEnabled(7, apiVersion);
    if (false) {
      const tagName = getComponentRegisteredName(Ctor);
      logWarnOnce(`Component <${tagName}> set static formAssociated to true, but form association is not enabled because the API version is ${apiVersion}. To enable form association, update the LWC component API version to 61 or above. https://lwc.dev/guide/versioning`);
    }
    return ctorFormAssociated && apiFeatureEnabled;
  }
  var TargetToReactiveRecordMap = /* @__PURE__ */ new WeakMap();
  function getReactiveRecord(target) {
    let reactiveRecord = TargetToReactiveRecordMap.get(target);
    if (isUndefined$1(reactiveRecord)) {
      const newRecord = create(null);
      reactiveRecord = newRecord;
      TargetToReactiveRecordMap.set(target, newRecord);
    }
    return reactiveRecord;
  }
  var currentReactiveObserver = null;
  function valueMutated(target, key) {
    const reactiveRecord = TargetToReactiveRecordMap.get(target);
    if (!isUndefined$1(reactiveRecord)) {
      const reactiveObservers = reactiveRecord[key];
      if (!isUndefined$1(reactiveObservers)) {
        for (let i2 = 0, len = reactiveObservers.length; i2 < len; i2 += 1) {
          const ro = reactiveObservers[i2];
          if (false) {
            logMutation(ro, target, key);
          }
          ro.notify();
        }
      }
    }
  }
  function valueObserved(target, key) {
    if (currentReactiveObserver === null) {
      return;
    }
    const ro = currentReactiveObserver;
    const reactiveRecord = getReactiveRecord(target);
    let reactiveObservers = reactiveRecord[key];
    if (isUndefined$1(reactiveObservers)) {
      reactiveObservers = [];
      reactiveRecord[key] = reactiveObservers;
    } else if (reactiveObservers[0] === ro) {
      return;
    }
    if (ArrayIndexOf.call(reactiveObservers, ro) === -1) {
      ro.link(reactiveObservers);
    }
  }
  var ReactiveObserver = class {
    constructor(callback) {
      this.listeners = [];
      this.callback = callback;
    }
    observe(job) {
      const inceptionReactiveRecord = currentReactiveObserver;
      currentReactiveObserver = this;
      let error;
      try {
        job();
      } catch (e) {
        error = Object(e);
      } finally {
        currentReactiveObserver = inceptionReactiveRecord;
        if (error !== void 0) {
          throw error;
        }
      }
    }
    /**
     * This method is responsible for disconnecting the Reactive Observer
     * from any Reactive Record that has a reference to it, to prevent future
     * notifications about previously recorded access.
     */
    reset() {
      const { listeners } = this;
      const len = listeners.length;
      if (len > 0) {
        for (let i2 = 0; i2 < len; i2++) {
          const set = listeners[i2];
          const setLength = set.length;
          if (setLength > 1) {
            const index = ArrayIndexOf.call(set, this);
            set[index] = set[setLength - 1];
          }
          ArrayPop.call(set);
        }
        listeners.length = 0;
      }
    }
    // friend methods
    notify() {
      this.callback.call(void 0, this);
    }
    link(reactiveObservers) {
      ArrayPush$1.call(reactiveObservers, this);
      ArrayPush$1.call(this.listeners, reactiveObservers);
    }
    isObserving() {
      return currentReactiveObserver === this;
    }
  };
  var TargetToSignalTrackerMap = /* @__PURE__ */ new WeakMap();
  function getSignalTracker(target) {
    let signalTracker = TargetToSignalTrackerMap.get(target);
    if (isUndefined$1(signalTracker)) {
      signalTracker = new SignalTracker();
      TargetToSignalTrackerMap.set(target, signalTracker);
    }
    return signalTracker;
  }
  function subscribeToSignal(target, signal, update) {
    const signalTracker = getSignalTracker(target);
    if (isFalse(signalTracker.seen(signal))) {
      signalTracker.subscribeToSignal(signal, update);
    }
  }
  function unsubscribeFromSignals(target) {
    if (TargetToSignalTrackerMap.has(target)) {
      const signalTracker = getSignalTracker(target);
      signalTracker.unsubscribeFromSignals();
      signalTracker.reset();
    }
  }
  var errorWithStack = (err) => {
    if (typeof err !== "object" || err === null) {
      return String(err);
    }
    const stack = "stack" in err ? String(err.stack) : "";
    const message = "message" in err ? String(err.message) : "";
    const constructor = err.constructor.name;
    return stack.includes(message) ? stack : `${constructor}: ${message}
${stack}`;
  };
  var SignalTracker = class {
    constructor() {
      this.signalToUnsubscribeMap = /* @__PURE__ */ new Map();
    }
    seen(signal) {
      return this.signalToUnsubscribeMap.has(signal);
    }
    subscribeToSignal(signal, update) {
      try {
        const unsubscribe = signal.subscribe(update);
        if (isFunction$1(unsubscribe)) {
          this.signalToUnsubscribeMap.set(signal, unsubscribe);
        }
      } catch (err) {
        logWarnOnce(`Attempted to subscribe to an object that has the shape of a signal but received the following error: ${errorWithStack(err)}`);
      }
    }
    unsubscribeFromSignals() {
      try {
        this.signalToUnsubscribeMap.forEach((unsubscribe) => unsubscribe());
      } catch (err) {
        logWarnOnce(`Attempted to call a signal's unsubscribe callback but received the following error: ${errorWithStack(err)}`);
      }
    }
    reset() {
      this.signalToUnsubscribeMap.clear();
    }
  };
  function componentValueMutated(vm, key) {
    {
      valueMutated(vm.component, key);
    }
  }
  function componentValueObserved(vm, key, target = {}) {
    const { component, tro } = vm;
    {
      valueObserved(component, key);
    }
    if (lwcRuntimeFlags.ENABLE_EXPERIMENTAL_SIGNALS && isObject(target) && !isNull(target) && true && // Only subscribe if a template is being rendered by the engine
    tro.isObserving()) {
      if (isTrustedSignal(target)) {
        subscribeToSignal(component, target, tro.notify.bind(tro));
      }
    }
  }
  function createReactiveObserver(callback) {
    return new ReactiveObserver(callback);
  }
  function resolveCircularModuleDependency(fn) {
    const module = fn();
    return module?.__esModule ? module.default : module;
  }
  function isCircularModuleDependency(obj) {
    return isFunction$1(obj) && hasOwnProperty$1.call(obj, "__circular__");
  }
  var instrumentDef = globalThis.__lwc_instrument_cmp_def ?? noop;
  var instrumentInstance = globalThis.__lwc_instrument_cmp_instance ?? noop;
  var HTMLElementConstructor = typeof HTMLElement !== "undefined" ? HTMLElement : function() {
  };
  var HTMLElementPrototype = HTMLElementConstructor.prototype;
  var ariaReflectionPolyfillDescriptors = create(null);
  for (const [propName, attrName] of entries(AriaPropNameToAttrNameMap)) {
    if (isUndefined$1(getPropertyDescriptor(HTMLElementPrototype, propName))) {
      ariaReflectionPolyfillDescriptors[propName] = {
        get() {
          return this.getAttribute(attrName);
        },
        set(newValue) {
          if (isNull(newValue)) {
            this.removeAttribute(attrName);
          } else {
            this.setAttribute(attrName, newValue);
          }
        },
        // configurable and enumerable to allow it to be overridden – this mimics Safari's/Chrome's behavior
        configurable: true,
        enumerable: true
      };
    }
  }
  for (const [attrName, propName] of entries(AriaAttrNameToPropNameMap)) {
  }
  var HTMLElementOriginalDescriptors = create(null);
  forEach.call(keys(AriaPropNameToAttrNameMap), (propName) => {
    const descriptor = getPropertyDescriptor(HTMLElementPrototype, propName);
    if (!isUndefined$1(descriptor)) {
      HTMLElementOriginalDescriptors[propName] = descriptor;
    }
  });
  for (const propName of REFLECTIVE_GLOBAL_PROPERTY_SET) {
    const descriptor = getPropertyDescriptor(HTMLElementPrototype, propName);
    if (!isUndefined$1(descriptor)) {
      HTMLElementOriginalDescriptors[propName] = descriptor;
    }
  }
  var lockerModeComponents = /* @__PURE__ */ new WeakSet();
  function isLockerModeComponent(Ctor) {
    return lockerModeComponents.has(Ctor);
  }
  function updateComponentValue(vm, key, newValue) {
    const { cmpFields } = vm;
    if (newValue !== cmpFields[key]) {
      cmpFields[key] = newValue;
      componentValueMutated(vm, key);
    }
  }
  var { isArray } = Array;
  var { prototype: ObjectDotPrototype, getPrototypeOf, create: ObjectCreate, defineProperty: ObjectDefineProperty, isExtensible, getOwnPropertyDescriptor, getOwnPropertyNames, getOwnPropertySymbols, preventExtensions, hasOwnProperty } = Object;
  var { push: ArrayPush, concat: ArrayConcat } = Array.prototype;
  function isUndefined(obj) {
    return obj === void 0;
  }
  function isFunction(obj) {
    return typeof obj === "function";
  }
  var proxyToValueMap = /* @__PURE__ */ new WeakMap();
  function registerProxy(proxy, value) {
    proxyToValueMap.set(proxy, value);
  }
  var unwrap$1 = (replicaOrAny) => proxyToValueMap.get(replicaOrAny) || replicaOrAny;
  var BaseProxyHandler = class {
    constructor(membrane, value) {
      this.originalTarget = value;
      this.membrane = membrane;
    }
    // Shared utility methods
    wrapDescriptor(descriptor) {
      if (hasOwnProperty.call(descriptor, "value")) {
        descriptor.value = this.wrapValue(descriptor.value);
      } else {
        const { set: originalSet, get: originalGet } = descriptor;
        if (!isUndefined(originalGet)) {
          descriptor.get = this.wrapGetter(originalGet);
        }
        if (!isUndefined(originalSet)) {
          descriptor.set = this.wrapSetter(originalSet);
        }
      }
      return descriptor;
    }
    copyDescriptorIntoShadowTarget(shadowTarget, key) {
      const { originalTarget } = this;
      const originalDescriptor = getOwnPropertyDescriptor(originalTarget, key);
      if (!isUndefined(originalDescriptor)) {
        const wrappedDesc = this.wrapDescriptor(originalDescriptor);
        ObjectDefineProperty(shadowTarget, key, wrappedDesc);
      }
    }
    lockShadowTarget(shadowTarget) {
      const { originalTarget } = this;
      const targetKeys = ArrayConcat.call(getOwnPropertyNames(originalTarget), getOwnPropertySymbols(originalTarget));
      targetKeys.forEach((key) => {
        this.copyDescriptorIntoShadowTarget(shadowTarget, key);
      });
      const { membrane: { tagPropertyKey } } = this;
      if (!isUndefined(tagPropertyKey) && !hasOwnProperty.call(shadowTarget, tagPropertyKey)) {
        ObjectDefineProperty(shadowTarget, tagPropertyKey, ObjectCreate(null));
      }
      preventExtensions(shadowTarget);
    }
    // Shared Traps
    // TODO: apply() is never called
    /* istanbul ignore next */
    apply(shadowTarget, thisArg, argArray) {
    }
    // TODO: construct() is never called
    /* istanbul ignore next */
    construct(shadowTarget, argArray, newTarget) {
    }
    get(shadowTarget, key) {
      const { originalTarget, membrane: { valueObserved: valueObserved2 } } = this;
      const value = originalTarget[key];
      valueObserved2(originalTarget, key);
      return this.wrapValue(value);
    }
    has(shadowTarget, key) {
      const { originalTarget, membrane: { tagPropertyKey, valueObserved: valueObserved2 } } = this;
      valueObserved2(originalTarget, key);
      return key in originalTarget || key === tagPropertyKey;
    }
    ownKeys(shadowTarget) {
      const { originalTarget, membrane: { tagPropertyKey } } = this;
      const keys2 = isUndefined(tagPropertyKey) || hasOwnProperty.call(originalTarget, tagPropertyKey) ? [] : [tagPropertyKey];
      ArrayPush.apply(keys2, getOwnPropertyNames(originalTarget));
      ArrayPush.apply(keys2, getOwnPropertySymbols(originalTarget));
      return keys2;
    }
    isExtensible(shadowTarget) {
      const { originalTarget } = this;
      if (!isExtensible(shadowTarget)) {
        return false;
      }
      if (!isExtensible(originalTarget)) {
        this.lockShadowTarget(shadowTarget);
        return false;
      }
      return true;
    }
    getPrototypeOf(shadowTarget) {
      const { originalTarget } = this;
      return getPrototypeOf(originalTarget);
    }
    getOwnPropertyDescriptor(shadowTarget, key) {
      const { originalTarget, membrane: { valueObserved: valueObserved2, tagPropertyKey } } = this;
      valueObserved2(originalTarget, key);
      let desc = getOwnPropertyDescriptor(originalTarget, key);
      if (isUndefined(desc)) {
        if (key !== tagPropertyKey) {
          return void 0;
        }
        desc = { value: void 0, writable: false, configurable: false, enumerable: false };
        ObjectDefineProperty(shadowTarget, tagPropertyKey, desc);
        return desc;
      }
      if (desc.configurable === false) {
        this.copyDescriptorIntoShadowTarget(shadowTarget, key);
      }
      return this.wrapDescriptor(desc);
    }
  };
  var getterMap$1 = /* @__PURE__ */ new WeakMap();
  var setterMap$1 = /* @__PURE__ */ new WeakMap();
  var reverseGetterMap = /* @__PURE__ */ new WeakMap();
  var reverseSetterMap = /* @__PURE__ */ new WeakMap();
  var ReactiveProxyHandler = class extends BaseProxyHandler {
    wrapValue(value) {
      return this.membrane.getProxy(value);
    }
    wrapGetter(originalGet) {
      const wrappedGetter = getterMap$1.get(originalGet);
      if (!isUndefined(wrappedGetter)) {
        return wrappedGetter;
      }
      const handler = this;
      const get = function() {
        return handler.wrapValue(originalGet.call(unwrap$1(this)));
      };
      getterMap$1.set(originalGet, get);
      reverseGetterMap.set(get, originalGet);
      return get;
    }
    wrapSetter(originalSet) {
      const wrappedSetter = setterMap$1.get(originalSet);
      if (!isUndefined(wrappedSetter)) {
        return wrappedSetter;
      }
      const set = function(v) {
        originalSet.call(unwrap$1(this), unwrap$1(v));
      };
      setterMap$1.set(originalSet, set);
      reverseSetterMap.set(set, originalSet);
      return set;
    }
    unwrapDescriptor(descriptor) {
      if (hasOwnProperty.call(descriptor, "value")) {
        descriptor.value = unwrap$1(descriptor.value);
      } else {
        const { set, get } = descriptor;
        if (!isUndefined(get)) {
          descriptor.get = this.unwrapGetter(get);
        }
        if (!isUndefined(set)) {
          descriptor.set = this.unwrapSetter(set);
        }
      }
      return descriptor;
    }
    unwrapGetter(redGet) {
      const reverseGetter = reverseGetterMap.get(redGet);
      if (!isUndefined(reverseGetter)) {
        return reverseGetter;
      }
      const handler = this;
      const get = function() {
        return unwrap$1(redGet.call(handler.wrapValue(this)));
      };
      getterMap$1.set(get, redGet);
      reverseGetterMap.set(redGet, get);
      return get;
    }
    unwrapSetter(redSet) {
      const reverseSetter = reverseSetterMap.get(redSet);
      if (!isUndefined(reverseSetter)) {
        return reverseSetter;
      }
      const handler = this;
      const set = function(v) {
        redSet.call(handler.wrapValue(this), handler.wrapValue(v));
      };
      setterMap$1.set(set, redSet);
      reverseSetterMap.set(redSet, set);
      return set;
    }
    set(shadowTarget, key, value) {
      const { originalTarget, membrane: { valueMutated: valueMutated2 } } = this;
      const oldValue = originalTarget[key];
      if (oldValue !== value) {
        originalTarget[key] = value;
        valueMutated2(originalTarget, key);
      } else if (key === "length" && isArray(originalTarget)) {
        valueMutated2(originalTarget, key);
      }
      return true;
    }
    deleteProperty(shadowTarget, key) {
      const { originalTarget, membrane: { valueMutated: valueMutated2 } } = this;
      delete originalTarget[key];
      valueMutated2(originalTarget, key);
      return true;
    }
    setPrototypeOf(shadowTarget, prototype) {
    }
    preventExtensions(shadowTarget) {
      if (isExtensible(shadowTarget)) {
        const { originalTarget } = this;
        preventExtensions(originalTarget);
        if (isExtensible(originalTarget)) {
          return false;
        }
        this.lockShadowTarget(shadowTarget);
      }
      return true;
    }
    defineProperty(shadowTarget, key, descriptor) {
      const { originalTarget, membrane: { valueMutated: valueMutated2, tagPropertyKey } } = this;
      if (key === tagPropertyKey && !hasOwnProperty.call(originalTarget, key)) {
        return true;
      }
      ObjectDefineProperty(originalTarget, key, this.unwrapDescriptor(descriptor));
      if (descriptor.configurable === false) {
        this.copyDescriptorIntoShadowTarget(shadowTarget, key);
      }
      valueMutated2(originalTarget, key);
      return true;
    }
  };
  var getterMap = /* @__PURE__ */ new WeakMap();
  var setterMap = /* @__PURE__ */ new WeakMap();
  var ReadOnlyHandler = class extends BaseProxyHandler {
    wrapValue(value) {
      return this.membrane.getReadOnlyProxy(value);
    }
    wrapGetter(originalGet) {
      const wrappedGetter = getterMap.get(originalGet);
      if (!isUndefined(wrappedGetter)) {
        return wrappedGetter;
      }
      const handler = this;
      const get = function() {
        return handler.wrapValue(originalGet.call(unwrap$1(this)));
      };
      getterMap.set(originalGet, get);
      return get;
    }
    wrapSetter(originalSet) {
      const wrappedSetter = setterMap.get(originalSet);
      if (!isUndefined(wrappedSetter)) {
        return wrappedSetter;
      }
      const set = function(v) {
      };
      setterMap.set(originalSet, set);
      return set;
    }
    set(shadowTarget, key, value) {
      return false;
    }
    deleteProperty(shadowTarget, key) {
      return false;
    }
    setPrototypeOf(shadowTarget, prototype) {
    }
    preventExtensions(shadowTarget) {
      return false;
    }
    defineProperty(shadowTarget, key, descriptor) {
      return false;
    }
  };
  function defaultValueIsObservable(value) {
    if (value === null) {
      return false;
    }
    if (typeof value !== "object") {
      return false;
    }
    if (isArray(value)) {
      return true;
    }
    const proto = getPrototypeOf(value);
    return proto === ObjectDotPrototype || proto === null || getPrototypeOf(proto) === null;
  }
  var defaultValueObserved = (obj, key) => {
  };
  var defaultValueMutated = (obj, key) => {
  };
  function createShadowTarget(value) {
    return isArray(value) ? [] : {};
  }
  var ObservableMembrane = class {
    constructor(options = {}) {
      this.readOnlyObjectGraph = /* @__PURE__ */ new WeakMap();
      this.reactiveObjectGraph = /* @__PURE__ */ new WeakMap();
      const { valueMutated: valueMutated2, valueObserved: valueObserved2, valueIsObservable, tagPropertyKey } = options;
      this.valueMutated = isFunction(valueMutated2) ? valueMutated2 : defaultValueMutated;
      this.valueObserved = isFunction(valueObserved2) ? valueObserved2 : defaultValueObserved;
      this.valueIsObservable = isFunction(valueIsObservable) ? valueIsObservable : defaultValueIsObservable;
      this.tagPropertyKey = tagPropertyKey;
    }
    getProxy(value) {
      const unwrappedValue = unwrap$1(value);
      if (this.valueIsObservable(unwrappedValue)) {
        if (this.readOnlyObjectGraph.get(unwrappedValue) === value) {
          return value;
        }
        return this.getReactiveHandler(unwrappedValue);
      }
      return unwrappedValue;
    }
    getReadOnlyProxy(value) {
      value = unwrap$1(value);
      if (this.valueIsObservable(value)) {
        return this.getReadOnlyHandler(value);
      }
      return value;
    }
    unwrapProxy(p) {
      return unwrap$1(p);
    }
    getReactiveHandler(value) {
      let proxy = this.reactiveObjectGraph.get(value);
      if (isUndefined(proxy)) {
        const handler = new ReactiveProxyHandler(this, value);
        proxy = new Proxy(createShadowTarget(value), handler);
        registerProxy(proxy, value);
        this.reactiveObjectGraph.set(value, proxy);
      }
      return proxy;
    }
    getReadOnlyHandler(value) {
      let proxy = this.readOnlyObjectGraph.get(value);
      if (isUndefined(proxy)) {
        const handler = new ReadOnlyHandler(this, value);
        proxy = new Proxy(createShadowTarget(value), handler);
        registerProxy(proxy, value);
        this.readOnlyObjectGraph.set(value, proxy);
      }
      return proxy;
    }
  };
  var lockerLivePropertyKey = /* @__PURE__ */ Symbol.for("@@lockerLiveValue");
  var reactiveMembrane = new ObservableMembrane({
    valueObserved,
    valueMutated,
    tagPropertyKey: lockerLivePropertyKey
  });
  function getReadOnlyProxy(value) {
    return reactiveMembrane.getReadOnlyProxy(value);
  }
  function getReactiveProxy(value) {
    return reactiveMembrane.getProxy(value);
  }
  function markLockerLiveObject(obj) {
    {
      obj[lockerLivePropertyKey] = void 0;
    }
  }
  function createBridgeToElementDescriptor(propName, descriptor) {
    const { get, set, enumerable, configurable } = descriptor;
    if (!isFunction$1(get)) {
      throw new TypeError(`Detected invalid public property descriptor for HTMLElement.prototype.${propName} definition. Missing the standard getter.`);
    }
    if (!isFunction$1(set)) {
      throw new TypeError(`Detected invalid public property descriptor for HTMLElement.prototype.${propName} definition. Missing the standard setter.`);
    }
    return {
      enumerable,
      configurable,
      get() {
        const vm = getAssociatedVM(this);
        if (isBeingConstructed(vm)) {
          if (false) {
            logError(`The value of property \`${propName}\` can't be read from the constructor because the owner component hasn't set the value yet. Instead, use the constructor to set a default value for the property.`, vm);
          }
          return;
        }
        componentValueObserved(vm, propName);
        return get.call(vm.elm);
      },
      set(newValue) {
        const vm = getAssociatedVM(this);
        if (false) {
          const vmBeingRendered2 = getVMBeingRendered();
          if (isInvokingRender) {
            logError(`${vmBeingRendered2}.render() method has side effects on the state of ${vm}.${propName}`);
          }
          if (isUpdatingTemplate) {
            logError(`When updating the template of ${vmBeingRendered2}, one of the accessors used by the template has side effects on the state of ${vm}.${propName}`);
          }
          if (isBeingConstructed(vm)) {
            logError(`Failed to construct '${getComponentTag(vm)}': The result must not have attributes.`);
          }
          if (isObject(newValue) && !isNull(newValue)) {
            logError(`Invalid value "${newValue}" for "${propName}" of ${vm}. Value cannot be an object, must be a primitive value.`);
          }
        }
        updateComponentValue(vm, propName, newValue);
        return set.call(vm.elm, newValue);
      }
    };
  }
  var refsCache = /* @__PURE__ */ new WeakMap();
  var LightningElement = function() {
    if (isNull(vmBeingConstructed)) {
      throw new TypeError("Illegal constructor");
    }
    if (!new.target && !lwcRuntimeFlags.LEGACY_LOCKER_ENABLED && // Even if Locker is disabled at a page level, some individual components still run in Locker mode
    !isLockerModeComponent(vmBeingConstructed.def.ctor)) {
      throw new Error("LightningElement must be constructed.");
    }
    instrumentInstance(this, vmBeingConstructed);
    const vm = vmBeingConstructed;
    const { def, elm } = vm;
    const { bridge } = def;
    if (false) {
      const { assertInstanceOfHTMLElement } = vm.renderer;
      assertInstanceOfHTMLElement(vm.elm, `Component creation requires a DOM element to be associated to ${vm}.`);
    }
    setPrototypeOf(elm, bridge.prototype);
    vm.component = this;
    if (arguments.length === 1) {
      const { callHook: callHook2, setHook: setHook2, getHook: getHook2 } = arguments[0];
      vm.callHook = callHook2;
      vm.setHook = setHook2;
      vm.getHook = getHook2;
    }
    markLockerLiveObject(this);
    associateVM(this, vm);
    associateVM(elm, vm);
    if (vm.renderMode === 1) {
      vm.renderRoot = doAttachShadow(vm);
    } else {
      vm.renderRoot = elm;
    }
    if (false) {
      patchCustomElementWithRestrictions(elm);
    }
    return this;
  };
  function doAttachShadow(vm) {
    const { elm, mode, shadowMode, def: { ctor }, renderer: { attachShadow } } = vm;
    const shadowRoot = attachShadow(elm, {
      [KEY__SYNTHETIC_MODE]: shadowMode === 1,
      delegatesFocus: Boolean(ctor.delegatesFocus),
      mode
    });
    vm.shadowRoot = shadowRoot;
    associateVM(shadowRoot, vm);
    if (false) {
      patchShadowRootWithRestrictions(shadowRoot);
    }
    return shadowRoot;
  }
  LightningElement.prototype = {
    constructor: LightningElement,
    dispatchEvent(event) {
      const vm = getAssociatedVM(this);
      const { elm, renderer: { dispatchEvent } } = vm;
      return dispatchEvent(elm, event);
    },
    addEventListener(type, listener, options) {
      const vm = getAssociatedVM(this);
      const { elm, renderer: { addEventListener } } = vm;
      if (false) {
        const vmBeingRendered2 = getVMBeingRendered();
        if (isInvokingRender) {
          logError(`${vmBeingRendered2}.render() method has side effects on the state of ${vm} by adding an event listener for "${type}".`);
        }
        if (isUpdatingTemplate) {
          logError(`Updating the template of ${vmBeingRendered2} has side effects on the state of ${vm} by adding an event listener for "${type}".`);
        }
        if (!isFunction$1(listener)) {
          logError(`Invalid second argument for this.addEventListener() in ${vm} for event "${type}". Expected an EventListener but received ${listener}.`);
        }
      }
      const wrappedListener = getWrappedComponentsListener(vm, listener);
      addEventListener(elm, type, wrappedListener, options);
    },
    removeEventListener(type, listener, options) {
      const vm = getAssociatedVM(this);
      const { elm, renderer: { removeEventListener } } = vm;
      const wrappedListener = getWrappedComponentsListener(vm, listener);
      removeEventListener(elm, type, wrappedListener, options);
    },
    hasAttribute(name) {
      const vm = getAssociatedVM(this);
      const { elm, renderer: { getAttribute } } = vm;
      return !isNull(getAttribute(elm, name));
    },
    hasAttributeNS(namespace, name) {
      const vm = getAssociatedVM(this);
      const { elm, renderer: { getAttribute } } = vm;
      return !isNull(getAttribute(elm, name, namespace));
    },
    removeAttribute(name) {
      const vm = getAssociatedVM(this);
      const { elm, renderer: { removeAttribute } } = vm;
      removeAttribute(elm, name);
    },
    removeAttributeNS(namespace, name) {
      const { elm, renderer: { removeAttribute } } = getAssociatedVM(this);
      removeAttribute(elm, name, namespace);
    },
    getAttribute(name) {
      const vm = getAssociatedVM(this);
      const { elm } = vm;
      const { getAttribute } = vm.renderer;
      return getAttribute(elm, name);
    },
    getAttributeNS(namespace, name) {
      const vm = getAssociatedVM(this);
      const { elm } = vm;
      const { getAttribute } = vm.renderer;
      return getAttribute(elm, name, namespace);
    },
    setAttribute(name, value) {
      const vm = getAssociatedVM(this);
      const { elm, renderer: { setAttribute } } = vm;
      if (false) {
        if (isBeingConstructed(vm)) {
          logError(`Failed to construct '${getComponentTag(vm)}': The result must not have attributes.`);
        }
      }
      setAttribute(elm, name, value);
    },
    setAttributeNS(namespace, name, value) {
      const vm = getAssociatedVM(this);
      const { elm, renderer: { setAttribute } } = vm;
      if (false) {
        if (isBeingConstructed(vm)) {
          logError(`Failed to construct '${getComponentTag(vm)}': The result must not have attributes.`);
        }
      }
      setAttribute(elm, name, value, namespace);
    },
    getBoundingClientRect() {
      const vm = getAssociatedVM(this);
      const { elm, renderer: { getBoundingClientRect } } = vm;
      if (false) {
        warnIfInvokedDuringConstruction(vm, "getBoundingClientRect()");
      }
      return getBoundingClientRect(elm);
    },
    attachInternals() {
      const vm = getAssociatedVM(this);
      const { def: { ctor }, elm, apiVersion, renderer: { attachInternals } } = vm;
      if (!isAPIFeatureEnabled(7, apiVersion)) {
        throw new Error(`The attachInternals API is only supported in API version 61 and above. The current version is ${apiVersion}. To use this API, update the LWC component API version. https://lwc.dev/guide/versioning`);
      }
      const internals = attachInternals(elm);
      if (vm.shadowMode === 1 && supportsSyntheticElementInternals(ctor)) {
        const handler = {
          get(target, prop) {
            if (prop === "shadowRoot") {
              return vm.shadowRoot;
            }
            const value = Reflect.get(target, prop);
            if (typeof value === "function") {
              return value.bind(target);
            }
            return value;
          },
          set(target, prop, value) {
            return Reflect.set(target, prop, value);
          }
        };
        return new Proxy(internals, handler);
      } else if (vm.shadowMode === 1) {
        throw new Error("attachInternals API is not supported in synthetic shadow.");
      }
      return internals;
    },
    get isConnected() {
      const vm = getAssociatedVM(this);
      const { elm, renderer: { isConnected } } = vm;
      return isConnected(elm);
    },
    get classList() {
      const vm = getAssociatedVM(this);
      const { elm, renderer: { getClassList } } = vm;
      if (false) {
        if (isBeingConstructed(vm)) {
          logError(`Failed to construct ${vm}: The result must not have attributes. Adding or tampering with classname in constructor is not allowed in a web component, use connectedCallback() instead.`);
        }
      }
      return getClassList(elm);
    },
    get template() {
      const vm = getAssociatedVM(this);
      if (false) {
        if (vm.renderMode === 0) {
          logError("`this.template` returns null for light DOM components. Since there is no shadow, the rendered content can be accessed via `this` itself. e.g. instead of `this.template.querySelector`, use `this.querySelector`.");
        }
      }
      return vm.shadowRoot;
    },
    get hostElement() {
      const vm = getAssociatedVM(this);
      const apiVersion = getComponentAPIVersion(vm.def.ctor);
      if (!isAPIFeatureEnabled(8, apiVersion)) {
        if (false) {
          logWarnOnce("The `this.hostElement` API within LightningElement is only supported in API version 62 and above. Increase the API version to use it.");
        }
        return void 0;
      }
      if (false) {
        assert2.isTrue(vm.elm instanceof Element, `this.hostElement should be an Element, found: ${vm.elm}`);
      }
      return vm.elm;
    },
    get refs() {
      const vm = getAssociatedVM(this);
      if (isUpdatingTemplate) {
        if (false) {
          logError(`this.refs should not be called while ${getComponentTag(vm)} is rendering. Use this.refs only when the DOM is stable, e.g. in renderedCallback().`);
        }
        return;
      }
      if (false) {
        warnIfInvokedDuringConstruction(vm, "refs");
      }
      const { refVNodes, cmpTemplate } = vm;
      if (false) {
        logError(`this.refs is undefined for ${getComponentTag(vm)}. This is either because the attached template has no "lwc:ref" directive, or this.refs was invoked before renderedCallback(). Use this.refs only when the referenced HTML elements have been rendered to the DOM, such as within renderedCallback() or disconnectedCallback().`);
      }
      if (isNull(refVNodes)) {
        return;
      }
      let refs = refsCache.get(refVNodes);
      if (isUndefined$1(refs)) {
        refs = create(null);
        for (const key of keys(refVNodes)) {
          refs[key] = refVNodes[key].elm;
        }
        freeze(refs);
        refsCache.set(refVNodes, refs);
      }
      return refs;
    },
    // For backwards compat, we allow component authors to set `refs` as an expando
    set refs(value) {
      defineProperty(this, "refs", {
        configurable: true,
        enumerable: true,
        writable: true,
        value
      });
    },
    get shadowRoot() {
      return null;
    },
    get children() {
      const vm = getAssociatedVM(this);
      const renderer2 = vm.renderer;
      if (false) {
        warnIfInvokedDuringConstruction(vm, "children");
      }
      return renderer2.getChildren(vm.elm);
    },
    get childNodes() {
      const vm = getAssociatedVM(this);
      const renderer2 = vm.renderer;
      if (false) {
        warnIfInvokedDuringConstruction(vm, "childNodes");
      }
      return renderer2.getChildNodes(vm.elm);
    },
    get firstChild() {
      const vm = getAssociatedVM(this);
      const renderer2 = vm.renderer;
      if (false) {
        warnIfInvokedDuringConstruction(vm, "firstChild");
      }
      return renderer2.getFirstChild(vm.elm);
    },
    get firstElementChild() {
      const vm = getAssociatedVM(this);
      const renderer2 = vm.renderer;
      if (false) {
        warnIfInvokedDuringConstruction(vm, "firstElementChild");
      }
      return renderer2.getFirstElementChild(vm.elm);
    },
    get lastChild() {
      const vm = getAssociatedVM(this);
      const renderer2 = vm.renderer;
      if (false) {
        warnIfInvokedDuringConstruction(vm, "lastChild");
      }
      return renderer2.getLastChild(vm.elm);
    },
    get lastElementChild() {
      const vm = getAssociatedVM(this);
      const renderer2 = vm.renderer;
      if (false) {
        warnIfInvokedDuringConstruction(vm, "lastElementChild");
      }
      return renderer2.getLastElementChild(vm.elm);
    },
    get ownerDocument() {
      const vm = getAssociatedVM(this);
      const renderer2 = vm.renderer;
      if (false) {
        warnIfInvokedDuringConstruction(vm, "ownerDocument");
      }
      return renderer2.ownerDocument(vm.elm);
    },
    get tagName() {
      const { elm, renderer: renderer2 } = getAssociatedVM(this);
      return renderer2.getTagName(elm);
    },
    get style() {
      const { elm, renderer: renderer2, def } = getAssociatedVM(this);
      const apiVersion = getComponentAPIVersion(def.ctor);
      if (!isAPIFeatureEnabled(9, apiVersion)) {
        if (false) {
          logWarnOnce("The `this.style` API within LightningElement returning the CSSStyleDeclaration is only supported in API version 62 and above. Increase the API version to use it.");
        }
        return void 0;
      }
      return renderer2.getStyle(elm);
    },
    render() {
      const vm = getAssociatedVM(this);
      return vm.def.template;
    },
    toString() {
      const vm = getAssociatedVM(this);
      return `[object ${vm.def.name}]`;
    }
  };
  var queryAndChildGetterDescriptors = create(null);
  var queryMethods = [
    "getElementsByClassName",
    "getElementsByTagName",
    "querySelector",
    "querySelectorAll"
  ];
  for (const queryMethod of queryMethods) {
    queryAndChildGetterDescriptors[queryMethod] = {
      value(arg) {
        const vm = getAssociatedVM(this);
        const { elm, renderer: renderer2 } = vm;
        if (false) {
          warnIfInvokedDuringConstruction(vm, `${queryMethod}()`);
        }
        return renderer2[queryMethod](elm, arg);
      },
      configurable: true,
      enumerable: true,
      writable: true
    };
  }
  defineProperties(LightningElement.prototype, queryAndChildGetterDescriptors);
  var lightningBasedDescriptors = create(null);
  for (const propName in HTMLElementOriginalDescriptors) {
    lightningBasedDescriptors[propName] = createBridgeToElementDescriptor(propName, HTMLElementOriginalDescriptors[propName]);
  }
  {
    for (const [propName, descriptor] of entries(ariaReflectionPolyfillDescriptors)) {
      lightningBasedDescriptors[propName] = createBridgeToElementDescriptor(propName, descriptor);
    }
  }
  defineProperties(LightningElement.prototype, lightningBasedDescriptors);
  defineProperty(LightningElement, "CustomElementConstructor", {
    get() {
      throw new ReferenceError("The current runtime does not support CustomElementConstructor.");
    },
    configurable: true
  });
  function createObservedFieldPropertyDescriptor(key) {
    return {
      get() {
        const vm = getAssociatedVM(this);
        const val = vm.cmpFields[key];
        componentValueObserved(vm, key, val);
        return val;
      },
      set(newValue) {
        const vm = getAssociatedVM(this);
        updateComponentValue(vm, key, newValue);
      },
      enumerable: true,
      configurable: true
    };
  }
  var AdapterToTokenMap = /* @__PURE__ */ new Map();
  function createContextWatcher(vm, wireDef, callbackWhenContextIsReady) {
    const { adapter } = wireDef;
    const adapterContextToken = AdapterToTokenMap.get(adapter);
    if (isUndefined$1(adapterContextToken)) {
      return;
    }
    const { elm, context: { wiredConnecting, wiredDisconnecting }, renderer: { registerContextConsumer } } = vm;
    ArrayPush$1.call(wiredConnecting, () => {
      registerContextConsumer(elm, adapterContextToken, {
        setNewContext(newContext) {
          callbackWhenContextIsReady(newContext);
          return true;
        },
        setDisconnectedCallback(disconnectCallback) {
          ArrayPush$1.call(wiredDisconnecting, disconnectCallback);
        }
      });
    });
  }
  var DeprecatedWiredElementHost = "$$DeprecatedWiredElementHostKey$$";
  var DeprecatedWiredParamsMeta = "$$DeprecatedWiredParamsMetaKey$$";
  var WireMetaMap = /* @__PURE__ */ new Map();
  function createFieldDataCallback(vm, name) {
    return (value) => {
      updateComponentValue(vm, name, value);
    };
  }
  function createMethodDataCallback(vm, method) {
    return (value) => {
      runWithBoundaryProtection(vm, vm.owner, noop, () => {
        method.call(vm.component, value);
      }, noop);
    };
  }
  function createConfigWatcher(component, configCallback, callbackWhenConfigIsReady) {
    let hasPendingConfig = false;
    const ro = createReactiveObserver(() => {
      if (hasPendingConfig === false) {
        hasPendingConfig = true;
        Promise.resolve().then(() => {
          hasPendingConfig = false;
          ro.reset();
          computeConfigAndUpdate();
        });
      }
    });
    if (false) {
      associateReactiveObserverWithVM(ro, getAssociatedVM(component));
    }
    const computeConfigAndUpdate = () => {
      let config;
      ro.observe(() => config = configCallback(component));
      callbackWhenConfigIsReady(config);
    };
    return {
      computeConfigAndUpdate,
      ro
    };
  }
  function createConnector(vm, name, wireDef) {
    const { method, adapter, configCallback, dynamic } = wireDef;
    let debugInfo;
    if (false) {
      const wiredPropOrMethod = isUndefined$1(method) ? name : method.name;
      debugInfo = create(null);
      debugInfo.wasDataProvisionedForConfig = false;
      vm.debugInfo[WIRE_DEBUG_ENTRY][wiredPropOrMethod] = debugInfo;
    }
    const fieldOrMethodCallback = isUndefined$1(method) ? createFieldDataCallback(vm, name) : createMethodDataCallback(vm, method);
    const dataCallback = (value) => {
      if (false) {
        debugInfo.data = value;
        debugInfo.wasDataProvisionedForConfig = true;
      }
      fieldOrMethodCallback(value);
    };
    let context;
    let connector;
    defineProperty(dataCallback, DeprecatedWiredElementHost, {
      value: vm.elm
    });
    defineProperty(dataCallback, DeprecatedWiredParamsMeta, {
      value: dynamic
    });
    runWithBoundaryProtection(vm, vm, noop, () => {
      connector = new adapter(dataCallback, { tagName: vm.tagName });
    }, noop);
    const updateConnectorConfig = (config) => {
      runWithBoundaryProtection(vm, vm, noop, () => {
        if (false) {
          debugInfo.config = config;
          debugInfo.context = context;
          debugInfo.wasDataProvisionedForConfig = false;
        }
        connector.update(config, context);
      }, noop);
    };
    const { computeConfigAndUpdate, ro } = createConfigWatcher(vm.component, configCallback, updateConnectorConfig);
    if (!isUndefined$1(adapter.contextSchema)) {
      createContextWatcher(vm, wireDef, (newContext) => {
        if (context !== newContext) {
          context = newContext;
          if (vm.state === 1) {
            computeConfigAndUpdate();
          }
        }
      });
    }
    return {
      // @ts-expect-error the boundary protection executes sync, connector is always defined
      connector,
      computeConfigAndUpdate,
      resetConfigWatcher: () => ro.reset()
    };
  }
  function storeWiredMethodMeta(descriptor, adapter, configCallback, dynamic) {
    if (adapter.adapter) {
      adapter = adapter.adapter;
    }
    const method = descriptor.value;
    const def = {
      adapter,
      method,
      configCallback,
      dynamic
    };
    WireMetaMap.set(descriptor, def);
  }
  function storeWiredFieldMeta(descriptor, adapter, configCallback, dynamic) {
    if (adapter.adapter) {
      adapter = adapter.adapter;
    }
    const def = {
      adapter,
      configCallback,
      dynamic
    };
    WireMetaMap.set(descriptor, def);
  }
  function installWireAdapters(vm) {
    const { context, def: { wire } } = vm;
    if (false) {
      vm.debugInfo[WIRE_DEBUG_ENTRY] = create(null);
    }
    const wiredConnecting = context.wiredConnecting = [];
    const wiredDisconnecting = context.wiredDisconnecting = [];
    for (const fieldNameOrMethod in wire) {
      const descriptor = wire[fieldNameOrMethod];
      const wireDef = WireMetaMap.get(descriptor);
      if (false) {
        assert2.invariant(wireDef, `Internal Error: invalid wire definition found.`);
      }
      if (!isUndefined$1(wireDef)) {
        const { connector, computeConfigAndUpdate, resetConfigWatcher } = createConnector(vm, fieldNameOrMethod, wireDef);
        const hasDynamicParams = wireDef.dynamic.length > 0;
        ArrayPush$1.call(wiredConnecting, () => {
          connector.connect();
          if (!lwcRuntimeFlags.ENABLE_WIRE_SYNC_EMIT) {
            if (hasDynamicParams) {
              Promise.resolve().then(computeConfigAndUpdate);
              return;
            }
          }
          computeConfigAndUpdate();
        });
        ArrayPush$1.call(wiredDisconnecting, () => {
          connector.disconnect();
          resetConfigWatcher();
        });
      }
    }
  }
  function connectWireAdapters(vm) {
    const { wiredConnecting } = vm.context;
    for (let i2 = 0, len = wiredConnecting.length; i2 < len; i2 += 1) {
      wiredConnecting[i2]();
    }
  }
  function disconnectWireAdapters(vm) {
    const { wiredDisconnecting } = vm.context;
    runWithBoundaryProtection(vm, vm, noop, () => {
      for (let i2 = 0, len = wiredDisconnecting.length; i2 < len; i2 += 1) {
        wiredDisconnecting[i2]();
      }
    }, noop);
  }
  function createPublicPropertyDescriptor(key) {
    return {
      get() {
        const vm = getAssociatedVM(this);
        if (isBeingConstructed(vm)) {
          if (false) {
            logError(`Can\u2019t read the value of property \`${toString(key)}\` from the constructor because the owner component hasn\u2019t set the value yet. Instead, use the constructor to set a default value for the property.`, vm);
          }
          return;
        }
        const val = vm.cmpProps[key];
        componentValueObserved(vm, key, val);
        return val;
      },
      set(newValue) {
        const vm = getAssociatedVM(this);
        if (false) {
          const vmBeingRendered2 = getVMBeingRendered();
          if (isInvokingRender) {
            logError(`render() method has side effects on the state of property "${toString(key)}"`, isNull(vmBeingRendered2) ? vm : vmBeingRendered2);
          }
          if (isUpdatingTemplate) {
            logError(`Updating the template has side effects on the state of property "${toString(key)}"`, isNull(vmBeingRendered2) ? vm : vmBeingRendered2);
          }
        }
        vm.cmpProps[key] = newValue;
        componentValueMutated(vm, key);
      },
      enumerable: true,
      configurable: true
    };
  }
  function createPublicAccessorDescriptor(key, descriptor) {
    const { get, set, enumerable, configurable } = descriptor;
    assert2.invariant(isFunction$1(get), `Invalid public accessor ${toString(key)} decorated with @api. The property is missing a getter.`);
    return {
      get() {
        if (false) {
          getAssociatedVM(this);
        }
        return get.call(this);
      },
      set(newValue) {
        const vm = getAssociatedVM(this);
        if (false) {
          const vmBeingRendered2 = getVMBeingRendered();
          if (isInvokingRender) {
            logError(`render() method has side effects on the state of property "${toString(key)}"`, isNull(vmBeingRendered2) ? vm : vmBeingRendered2);
          }
          if (isUpdatingTemplate) {
            logError(`Updating the template has side effects on the state of property "${toString(key)}"`, isNull(vmBeingRendered2) ? vm : vmBeingRendered2);
          }
        }
        if (set) {
          set.call(this, newValue);
        } else if (false) {
          logError(`Invalid attempt to set a new value for property "${toString(key)}" that does not has a setter decorated with @api.`, vm);
        }
      },
      enumerable,
      configurable
    };
  }
  function internalTrackDecorator(key) {
    return {
      get() {
        const vm = getAssociatedVM(this);
        const val = vm.cmpFields[key];
        componentValueObserved(vm, key, val);
        return val;
      },
      set(newValue) {
        const vm = getAssociatedVM(this);
        if (false) {
          const vmBeingRendered2 = getVMBeingRendered();
          if (isInvokingRender) {
            logError(`${vmBeingRendered2}.render() method has side effects on the state of ${vm}.${toString(key)}`);
          }
          if (isUpdatingTemplate) {
            logError(`Updating the template of ${vmBeingRendered2} has side effects on the state of ${vm}.${toString(key)}`);
          }
        }
        const reactiveOrAnyValue = getReactiveProxy(newValue);
        if (false) {
          trackTargetForMutationLogging(key, newValue);
        }
        updateComponentValue(vm, key, reactiveOrAnyValue);
      },
      enumerable: true,
      configurable: true
    };
  }
  function internalWireFieldDecorator(key) {
    return {
      get() {
        const vm = getAssociatedVM(this);
        componentValueObserved(vm, key);
        return vm.cmpFields[key];
      },
      set(value) {
        const vm = getAssociatedVM(this);
        updateComponentValue(vm, key, value);
      },
      enumerable: true,
      configurable: true
    };
  }
  function registerDecorators(Ctor, meta) {
    const proto = Ctor.prototype;
    const { publicProps, publicMethods, wire, track, fields } = meta;
    const apiMethods = create(null);
    const apiFields = create(null);
    const wiredMethods = create(null);
    const wiredFields = create(null);
    const observedFields = create(null);
    const apiFieldsConfig = create(null);
    let descriptor;
    if (!isUndefined$1(publicProps)) {
      for (const fieldName in publicProps) {
        const propConfig = publicProps[fieldName];
        apiFieldsConfig[fieldName] = propConfig.config;
        descriptor = getOwnPropertyDescriptor$1(proto, fieldName);
        if (propConfig.config > 0) {
          if (isUndefined$1(descriptor)) {
            throw new Error();
          }
          if (false) {
            validateAccessorDecoratedWithApi(Ctor, fieldName, descriptor);
          }
          descriptor = createPublicAccessorDescriptor(fieldName, descriptor);
        } else {
          if (false) {
            validateFieldDecoratedWithApi(Ctor, fieldName, descriptor);
          }
          if (!isUndefined$1(descriptor) && !isUndefined$1(descriptor.get)) {
            descriptor = createPublicAccessorDescriptor(fieldName, descriptor);
          } else {
            descriptor = createPublicPropertyDescriptor(fieldName);
          }
        }
        apiFields[fieldName] = descriptor;
        defineProperty(proto, fieldName, descriptor);
      }
    }
    if (!isUndefined$1(publicMethods)) {
      forEach.call(publicMethods, (methodName) => {
        descriptor = getOwnPropertyDescriptor$1(proto, methodName);
        if (false) {
          validateMethodDecoratedWithApi(Ctor, methodName, descriptor);
        }
        if (isUndefined$1(descriptor)) {
          throw new Error();
        }
        apiMethods[methodName] = descriptor;
      });
    }
    if (!isUndefined$1(wire)) {
      for (const fieldOrMethodName in wire) {
        const { adapter, method, config: configCallback, dynamic = [] } = wire[fieldOrMethodName];
        descriptor = getOwnPropertyDescriptor$1(proto, fieldOrMethodName);
        if (method === 1) {
          if (false) {
            if (!adapter) {
              logError(`@wire on method "${fieldOrMethodName}": adapter id must be truthy.`);
            }
            validateMethodDecoratedWithWire(Ctor, fieldOrMethodName, descriptor);
          }
          if (isUndefined$1(descriptor)) {
            throw new Error(`Missing descriptor for wired method "${fieldOrMethodName}".`);
          }
          wiredMethods[fieldOrMethodName] = descriptor;
          storeWiredMethodMeta(descriptor, adapter, configCallback, dynamic);
        } else {
          if (false) {
            if (!adapter) {
              logError(`@wire on field "${fieldOrMethodName}": adapter id must be truthy.`);
            }
            validateFieldDecoratedWithWire(Ctor, fieldOrMethodName, descriptor);
          }
          descriptor = internalWireFieldDecorator(fieldOrMethodName);
          wiredFields[fieldOrMethodName] = descriptor;
          storeWiredFieldMeta(descriptor, adapter, configCallback, dynamic);
          defineProperty(proto, fieldOrMethodName, descriptor);
        }
      }
    }
    if (!isUndefined$1(track)) {
      for (const fieldName in track) {
        descriptor = getOwnPropertyDescriptor$1(proto, fieldName);
        if (false) {
          validateFieldDecoratedWithTrack(Ctor, fieldName, descriptor);
        }
        descriptor = internalTrackDecorator(fieldName);
        defineProperty(proto, fieldName, descriptor);
      }
    }
    if (!isUndefined$1(fields)) {
      for (let i2 = 0, n = fields.length; i2 < n; i2++) {
        const fieldName = fields[i2];
        descriptor = getOwnPropertyDescriptor$1(proto, fieldName);
        if (false) {
          validateObservedField(Ctor, fieldName, descriptor);
        }
        const isDuplicatePublicProp = !isUndefined$1(publicProps) && fieldName in publicProps;
        const isDuplicateTrackedProp = !isUndefined$1(track) && fieldName in track;
        if (!isDuplicatePublicProp && !isDuplicateTrackedProp) {
          observedFields[fieldName] = createObservedFieldPropertyDescriptor(fieldName);
        }
      }
    }
    setDecoratorsMeta(Ctor, {
      apiMethods,
      apiFields,
      apiFieldsConfig,
      wiredMethods,
      wiredFields,
      observedFields
    });
    return Ctor;
  }
  var signedDecoratorToMetaMap = /* @__PURE__ */ new Map();
  function setDecoratorsMeta(Ctor, meta) {
    signedDecoratorToMetaMap.set(Ctor, meta);
  }
  var defaultMeta = {
    apiMethods: EmptyObject,
    apiFields: EmptyObject,
    apiFieldsConfig: EmptyObject,
    wiredMethods: EmptyObject,
    wiredFields: EmptyObject,
    observedFields: EmptyObject
  };
  function getDecoratorsMeta(Ctor) {
    const meta = signedDecoratorToMetaMap.get(Ctor);
    return isUndefined$1(meta) ? defaultMeta : meta;
  }
  if (false) {
    window.__lwcResetWarnedOnVersionMismatch = () => {
      warned = false;
    };
  }
  var signedTemplateSet = /* @__PURE__ */ new Set();
  function defaultEmptyTemplate() {
    return [];
  }
  signedTemplateSet.add(defaultEmptyTemplate);
  function isTemplateRegistered(tpl) {
    return signedTemplateSet.has(tpl);
  }
  function registerTemplate(tpl) {
    if (false) {
      checkVersionMismatch(tpl, "template");
    }
    signedTemplateSet.add(tpl);
    return tpl;
  }
  var cachedGetterByKey = create(null);
  var cachedSetterByKey = create(null);
  function assertPublicBridgeMember(vm, memberMap, memberName) {
    if (!hasOwnProperty$1.call(memberMap, memberName)) {
      throw new TypeError(`Invalid attempt to access "${memberName}" on <${vm.def.name}>. This member is not a public property or method of the component.`);
    }
  }
  function createGetter(key) {
    let fn = cachedGetterByKey[key];
    if (isUndefined$1(fn)) {
      fn = cachedGetterByKey[key] = function() {
        const vm = getAssociatedVM(this);
        assertPublicBridgeMember(vm, vm.def.props, key);
        const { getHook: getHook2 } = vm;
        return getHook2(vm.component, key);
      };
    }
    return fn;
  }
  function createSetter(key) {
    let fn = cachedSetterByKey[key];
    if (isUndefined$1(fn)) {
      fn = cachedSetterByKey[key] = function(newValue) {
        const vm = getAssociatedVM(this);
        assertPublicBridgeMember(vm, vm.def.props, key);
        const { setHook: setHook2 } = vm;
        newValue = getReadOnlyProxy(newValue);
        setHook2(vm.component, key, newValue);
      };
    }
    return fn;
  }
  function createMethodCaller(methodName) {
    return function() {
      const vm = getAssociatedVM(this);
      assertPublicBridgeMember(vm, vm.def.methods, methodName);
      const { callHook: callHook2, component } = vm;
      const fn = component[methodName];
      return callHook2(vm.component, fn, ArraySlice.call(arguments));
    };
  }
  function createAttributeChangedCallback(attributeToPropMap, superAttributeChangedCallback) {
    return function attributeChangedCallback(attrName, oldValue, newValue) {
      if (this instanceof BaseBridgeElement || lwcRuntimeFlags.ENABLE_LEGACY_ATTRIBUTE_CHANGED_CALLBACK) {
        if (oldValue === newValue) {
          return;
        }
        const propName = attributeToPropMap[attrName];
        if (isUndefined$1(propName)) {
          if (!isUndefined$1(superAttributeChangedCallback)) {
            superAttributeChangedCallback.apply(this, arguments);
          }
          return;
        }
        this[propName] = newValue;
      }
    };
  }
  function HTMLBridgeElementFactory(SuperClass, publicProperties, methods, observedFields, proto, hasCustomSuperClass) {
    const HTMLBridgeElement = class extends SuperClass {
    };
    const attributeToPropMap = create(null);
    const { attributeChangedCallback: superAttributeChangedCallback } = SuperClass.prototype;
    const { observedAttributes: superObservedAttributes = [] } = SuperClass;
    const descriptors = create(null);
    if (false) {
      if (!isUndefined$1(proto) && !isNull(proto) && !hasCustomSuperClass) {
        const nonPublicPropertiesToWarnOn = new Set([
          // getters, setters, and methods
          ...keys(getOwnPropertyDescriptors(proto)),
          // class properties
          ...observedFields
        ].filter((propName) => !(propName in HTMLElementPrototype) && !(propName in ariaReflectionPolyfillDescriptors)));
        for (const propName of nonPublicPropertiesToWarnOn) {
          if (ArrayIndexOf.call(publicProperties, propName) === -1) {
            descriptors[propName] = createAccessorThatWarns(propName);
          }
        }
      }
    }
    for (let i2 = 0, len = publicProperties.length; i2 < len; i2 += 1) {
      const propName = publicProperties[i2];
      attributeToPropMap[htmlPropertyToAttribute(propName)] = propName;
      descriptors[propName] = {
        get: createGetter(propName),
        set: createSetter(propName),
        enumerable: true,
        configurable: true
      };
    }
    for (let i2 = 0, len = methods.length; i2 < len; i2 += 1) {
      const methodName = methods[i2];
      descriptors[methodName] = {
        value: createMethodCaller(methodName),
        writable: true,
        configurable: true
      };
    }
    descriptors.attributeChangedCallback = {
      value: createAttributeChangedCallback(attributeToPropMap, superAttributeChangedCallback)
    };
    descriptors.attachInternals = {
      set() {
        if (false) {
          logWarn("attachInternals cannot be accessed outside of a component. Use this.attachInternals instead.");
        }
      },
      get() {
        if (false) {
          logWarn("attachInternals cannot be accessed outside of a component. Use this.attachInternals instead.");
        }
      }
    };
    descriptors.formAssociated = {
      set() {
        if (false) {
          logWarn("formAssociated cannot be accessed outside of a component. Set the value within the component class.");
        }
      },
      get() {
        if (false) {
          logWarn("formAssociated cannot be accessed outside of a component. Set the value within the component class.");
        }
      }
    };
    defineProperty(HTMLBridgeElement, "observedAttributes", {
      get() {
        return [...superObservedAttributes, ...keys(attributeToPropMap)];
      }
    });
    defineProperties(HTMLBridgeElement.prototype, descriptors);
    return HTMLBridgeElement;
  }
  var basePublicProperties = [
    ...getOwnPropertyNames$1(HTMLElementOriginalDescriptors),
    ...getOwnPropertyNames$1(ariaReflectionPolyfillDescriptors)
  ];
  var BaseBridgeElement = HTMLBridgeElementFactory(HTMLElementConstructor, basePublicProperties, [], [], null, false);
  freeze(BaseBridgeElement);
  seal(BaseBridgeElement.prototype);
  var VALID_SCOPE_TOKEN_REGEX = /^[a-zA-Z0-9\-_]+$/;
  if (false) {
    window.__lwcResetStylesheetCache = () => {
      stylesheetsToCssContent = /* @__PURE__ */ new WeakMap();
      cssContentToAbortControllers = /* @__PURE__ */ new Map();
    };
  }
  function getOrCreateAbortSignal(cssContent) {
    if (false) {
      return getOrCreateAbortControllerInDevMode(cssContent).signal;
    }
    return void 0;
  }
  function makeHostToken(token) {
    return `${token}-host`;
  }
  function createInlineStyleVNode(content) {
    return api.h("style", {
      key: "style",
      // special key
      attrs: {
        type: "text/css"
      }
    }, [api.t(content)]);
  }
  function updateStylesheetToken(vm, template) {
    const { elm, context, renderMode, shadowMode, renderer: { getClassList, removeAttribute, setAttribute } } = vm;
    const { stylesheets: newStylesheets } = template;
    const newStylesheetToken = template.stylesheetToken;
    const { stylesheets: newVmStylesheets } = vm;
    const isSyntheticShadow = renderMode === 1 && shadowMode === 1;
    const { hasScopedStyles } = context;
    let newToken;
    let newHasTokenInClass;
    let newHasTokenInAttribute;
    const oldToken = context.stylesheetToken;
    const oldHasTokenInClass = context.hasTokenInClass;
    const oldHasTokenInAttribute = context.hasTokenInAttribute;
    if (!isUndefined$1(oldToken)) {
      if (oldHasTokenInClass) {
        getClassList(elm).remove(makeHostToken(oldToken));
      }
      if (oldHasTokenInAttribute) {
        removeAttribute(elm, makeHostToken(oldToken));
      }
    }
    const hasNewStylesheets = hasStyles(newStylesheets);
    const hasNewVmStylesheets = hasStyles(newVmStylesheets);
    if (hasNewStylesheets || hasNewVmStylesheets) {
      newToken = newStylesheetToken;
    }
    if (!isUndefined$1(newToken)) {
      if (hasScopedStyles) {
        const hostScopeTokenClass = makeHostToken(newToken);
        getClassList(elm).add(hostScopeTokenClass);
        newHasTokenInClass = true;
      }
      if (isSyntheticShadow) {
        setAttribute(elm, makeHostToken(newToken), "");
        newHasTokenInAttribute = true;
      }
    }
    context.stylesheetToken = newToken;
    context.hasTokenInClass = newHasTokenInClass;
    context.hasTokenInAttribute = newHasTokenInAttribute;
  }
  function evaluateStylesheetsContent(stylesheets, stylesheetToken, vm) {
    const content = [];
    let root;
    for (let i2 = 0; i2 < stylesheets.length; i2++) {
      let stylesheet12 = stylesheets[i2];
      if (isArray$1(stylesheet12)) {
        ArrayPush$1.apply(content, evaluateStylesheetsContent(stylesheet12, stylesheetToken, vm));
      } else {
        if (false) {
          checkVersionMismatch(stylesheet12, "stylesheet");
          stylesheet12 = getStyleOrSwappedStyle(stylesheet12);
        }
        const isScopedCss = isTrue(stylesheet12[KEY__SCOPED_CSS]);
        const isNativeOnlyCss = isTrue(stylesheet12[KEY__NATIVE_ONLY_CSS]);
        const { renderMode, shadowMode } = vm;
        if (lwcRuntimeFlags.DISABLE_LIGHT_DOM_UNSCOPED_CSS && !isScopedCss && renderMode === 0) {
          logError("Unscoped CSS is not supported in Light DOM in this environment. Please use scoped CSS (*.scoped.css) instead of unscoped CSS (*.css). See also: https://sfdc.co/scoped-styles-light-dom");
          continue;
        }
        const scopeToken = isScopedCss || shadowMode === 1 && renderMode === 1 ? stylesheetToken : void 0;
        const useActualHostSelector = renderMode === 0 ? !isScopedCss : shadowMode === 0;
        let useNativeDirPseudoclass;
        if (renderMode === 1) {
          useNativeDirPseudoclass = shadowMode === 0;
        } else {
          if (isUndefined$1(root)) {
            root = getNearestShadowComponent(vm);
          }
          useNativeDirPseudoclass = isNull(root) || root.shadowMode === 0;
        }
        let cssContent;
        if (isNativeOnlyCss && renderMode === 1 && shadowMode === 1) {
          cssContent = "/* ignored native-only CSS */";
        } else {
          cssContent = stylesheet12(scopeToken, useActualHostSelector, useNativeDirPseudoclass);
        }
        if (false) {
          linkStylesheetToCssContentInDevMode(stylesheet12, cssContent);
        }
        ArrayPush$1.call(content, cssContent);
      }
    }
    return content;
  }
  function getStylesheetsContent(vm, template) {
    const { stylesheets, stylesheetToken } = template;
    const { stylesheets: vmStylesheets } = vm;
    if (!isUndefined$1(stylesheetToken) && !isValidScopeToken(stylesheetToken)) {
      throw new Error("stylesheet token must be a valid string");
    }
    const hasTemplateStyles = hasStyles(stylesheets);
    const hasVmStyles = hasStyles(vmStylesheets);
    if (hasTemplateStyles) {
      const content = evaluateStylesheetsContent(stylesheets, stylesheetToken, vm);
      if (hasVmStyles) {
        ArrayPush$1.apply(content, evaluateStylesheetsContent(vmStylesheets, stylesheetToken, vm));
      }
      return content;
    }
    if (hasVmStyles) {
      return evaluateStylesheetsContent(vmStylesheets, stylesheetToken, vm);
    }
    return EmptyArray;
  }
  function getNearestShadowComponent(vm) {
    let owner = vm;
    while (!isNull(owner)) {
      if (owner.renderMode === 1) {
        return owner;
      }
      owner = owner.owner;
    }
    return owner;
  }
  function getScopeTokenClass(owner) {
    const { cmpTemplate, context } = owner;
    return context.hasScopedStyles && cmpTemplate?.stylesheetToken || null;
  }
  function getNearestNativeShadowComponent(vm) {
    const owner = getNearestShadowComponent(vm);
    if (!isNull(owner) && owner.shadowMode === 1) {
      return null;
    }
    return owner;
  }
  function createStylesheet(vm, stylesheets) {
    const { renderMode, shadowMode, renderer: { insertStylesheet: insertStylesheet2 } } = vm;
    if (renderMode === 1 && shadowMode === 1) {
      for (let i2 = 0; i2 < stylesheets.length; i2++) {
        const stylesheet12 = stylesheets[i2];
        insertStylesheet2(stylesheet12, void 0, getOrCreateAbortSignal(stylesheet12));
      }
    } else if (vm.hydrated) {
      return ArrayMap.call(stylesheets, createInlineStyleVNode);
    } else {
      const root = getNearestNativeShadowComponent(vm);
      const target = isNull(root) ? void 0 : root.shadowRoot;
      for (let i2 = 0; i2 < stylesheets.length; i2++) {
        const stylesheet12 = stylesheets[i2];
        insertStylesheet2(stylesheet12, target, getOrCreateAbortSignal(stylesheet12));
      }
    }
    return null;
  }
  function isValidScopeToken(token) {
    if (!isString(token)) {
      return false;
    }
    return VALID_SCOPE_TOKEN_REGEX.test(token);
  }
  if (false) {
    window.__lwcResetHotSwaps = () => {
      swappedTemplateMap = /* @__PURE__ */ new WeakMap();
      swappedComponentMap = /* @__PURE__ */ new WeakMap();
      swappedStyleMap = /* @__PURE__ */ new WeakMap();
      activeTemplates = new WeakMultiMap();
      activeComponents = new WeakMultiMap();
      activeStyles = new WeakMultiMap();
    };
  }
  var CtorToDefMap = /* @__PURE__ */ new WeakMap();
  function getCtorProto(Ctor) {
    let proto = getPrototypeOf$1(Ctor);
    if (isNull(proto)) {
      throw new ReferenceError(`Invalid prototype chain for ${Ctor.name}, you must extend LightningElement.`);
    }
    if (isCircularModuleDependency(proto)) {
      const p = resolveCircularModuleDependency(proto);
      if (false) {
        if (isNull(p)) {
          throw new ReferenceError(`Circular module dependency for ${Ctor.name}, must resolve to a constructor that extends LightningElement.`);
        }
      }
      proto = p === proto ? LightningElement : p;
    }
    return proto;
  }
  function createComponentDef(Ctor) {
    if (!isComponentFeatureEnabled(Ctor)) {
      const metadata = getComponentMetadata(Ctor);
      const componentName = Ctor.name || metadata?.sel || "Unknown";
      const componentFeatureFlagPath = metadata?.componentFeatureFlag?.path || "Unknown";
      throw new Error(`Component ${componentName} is disabled by the feature flag at ${componentFeatureFlagPath}.`);
    }
    const { shadowSupportMode: ctorShadowSupportMode, renderMode: ctorRenderMode, formAssociated: ctorFormAssociated } = Ctor;
    if (false) {
      const ctorName = Ctor.name;
      if (!Ctor.constructor) {
        logError(`Missing ${ctorName}.constructor, ${ctorName} should have a "constructor" property.`);
      }
      if (!isUndefined$1(ctorShadowSupportMode) && ctorShadowSupportMode !== "any" && ctorShadowSupportMode !== "reset" && ctorShadowSupportMode !== "native") {
        logError(`Invalid value for static property shadowSupportMode: '${ctorShadowSupportMode}'`);
      }
      if (ctorShadowSupportMode === "any") {
        logWarn(`Invalid value 'any' for static property shadowSupportMode. 'any' is deprecated and will be removed in a future release--use 'native' instead.`);
      }
      if (!isUndefined$1(ctorRenderMode) && ctorRenderMode !== "light" && ctorRenderMode !== "shadow") {
        logError(`Invalid value for static property renderMode: '${ctorRenderMode}'. renderMode must be either 'light' or 'shadow'.`);
      }
    }
    const decoratorsMeta = getDecoratorsMeta(Ctor);
    const { apiFields, apiFieldsConfig, apiMethods, wiredFields, wiredMethods, observedFields } = decoratorsMeta;
    const proto = Ctor.prototype;
    let { connectedCallback, disconnectedCallback, renderedCallback, errorCallback, formAssociatedCallback, formResetCallback, formDisabledCallback, formStateRestoreCallback, render } = proto;
    const superProto = getCtorProto(Ctor);
    const hasCustomSuperClass = superProto !== LightningElement;
    const superDef = hasCustomSuperClass ? getComponentInternalDef(superProto) : lightingElementDef;
    const bridge = HTMLBridgeElementFactory(superDef.bridge, keys(apiFields), keys(apiMethods), keys(observedFields), proto, hasCustomSuperClass);
    const props = assign(create(null), superDef.props, apiFields);
    const propsConfig = assign(create(null), superDef.propsConfig, apiFieldsConfig);
    const methods = assign(create(null), superDef.methods, apiMethods);
    const wire = assign(create(null), superDef.wire, wiredFields, wiredMethods);
    connectedCallback = connectedCallback || superDef.connectedCallback;
    disconnectedCallback = disconnectedCallback || superDef.disconnectedCallback;
    renderedCallback = renderedCallback || superDef.renderedCallback;
    errorCallback = errorCallback || superDef.errorCallback;
    formAssociatedCallback = formAssociatedCallback || superDef.formAssociatedCallback;
    formResetCallback = formResetCallback || superDef.formResetCallback;
    formDisabledCallback = formDisabledCallback || superDef.formDisabledCallback;
    formStateRestoreCallback = formStateRestoreCallback || superDef.formStateRestoreCallback;
    render = render || superDef.render;
    let shadowSupportMode = superDef.shadowSupportMode;
    if (!isUndefined$1(ctorShadowSupportMode)) {
      shadowSupportMode = ctorShadowSupportMode;
      if (isReportingEnabled() && (shadowSupportMode === "any" || shadowSupportMode === "native")) {
        report("ShadowSupportModeUsage", {
          tagName: Ctor.name,
          mode: shadowSupportMode
        });
      }
    }
    let renderMode = superDef.renderMode;
    if (!isUndefined$1(ctorRenderMode)) {
      renderMode = ctorRenderMode === "light" ? 0 : 1;
    }
    let formAssociated = superDef.formAssociated;
    if (!isUndefined$1(ctorFormAssociated)) {
      formAssociated = ctorFormAssociated;
    }
    const template = getComponentRegisteredTemplate(Ctor) || superDef.template;
    const name = Ctor.name || superDef.name;
    defineProperties(proto, observedFields);
    const def = {
      ctor: Ctor,
      name,
      wire,
      props,
      propsConfig,
      methods,
      bridge,
      template,
      renderMode,
      shadowSupportMode,
      formAssociated,
      connectedCallback,
      disconnectedCallback,
      errorCallback,
      formAssociatedCallback,
      formDisabledCallback,
      formResetCallback,
      formStateRestoreCallback,
      renderedCallback,
      render
    };
    instrumentDef(def);
    if (false) {
      freeze(Ctor.prototype);
    }
    return def;
  }
  function isComponentConstructor(ctor) {
    if (!isFunction$1(ctor)) {
      return false;
    }
    if (ctor.prototype instanceof LightningElement) {
      return true;
    }
    let current = ctor;
    do {
      if (isCircularModuleDependency(current)) {
        const circularResolved = resolveCircularModuleDependency(current);
        if (circularResolved === current) {
          return true;
        }
        current = circularResolved;
      }
      if (current === LightningElement) {
        return true;
      }
    } while (!isNull(current) && (current = getPrototypeOf$1(current)));
    return false;
  }
  function getComponentInternalDef(Ctor) {
    if (false) {
      Ctor = getComponentOrSwappedComponent(Ctor);
    }
    let def = CtorToDefMap.get(Ctor);
    if (isUndefined$1(def)) {
      if (isCircularModuleDependency(Ctor)) {
        const resolvedCtor = resolveCircularModuleDependency(Ctor);
        def = getComponentInternalDef(resolvedCtor);
        CtorToDefMap.set(Ctor, def);
        return def;
      }
      if (!isComponentConstructor(Ctor)) {
        throw new TypeError(`${Ctor} is not a valid component, or does not extends LightningElement from "lwc". You probably forgot to add the extend clause on the class declaration.`);
      }
      def = createComponentDef(Ctor);
      CtorToDefMap.set(Ctor, def);
    }
    return def;
  }
  function getComponentHtmlPrototype(Ctor) {
    const def = getComponentInternalDef(Ctor);
    return def.bridge;
  }
  var lightingElementDef = {
    name: LightningElement.name,
    props: lightningBasedDescriptors,
    propsConfig: EmptyObject,
    methods: EmptyObject,
    renderMode: 1,
    shadowSupportMode: "reset",
    formAssociated: void 0,
    wire: EmptyObject,
    bridge: BaseBridgeElement,
    template: defaultEmptyTemplate,
    render: LightningElement.prototype.render
  };
  function isVBaseElement(vnode) {
    const { type } = vnode;
    return type === 2 || type === 3;
  }
  function isSameVnode(vnode1, vnode2) {
    return vnode1.key === vnode2.key && vnode1.sel === vnode2.sel;
  }
  function isVCustomElement(vnode) {
    return vnode.type === 3;
  }
  function isVFragment(vnode) {
    return vnode.type === 5;
  }
  function isVScopedSlotFragment(vnode) {
    return vnode.type === 6;
  }
  function isVStatic(vnode) {
    return vnode.type === 4;
  }
  function isVStaticPartElement(vnode) {
    return vnode.type === 1;
  }
  var sanitizedHtmlContentSymbol = /* @__PURE__ */ Symbol("lwc-get-sanitized-html-content");
  var sanitizedContentToString = /* @__PURE__ */ new WeakMap();
  function isSanitizedHtmlContent(object) {
    if (!isObject(object) || isNull(object)) {
      return false;
    }
    if (lwcRuntimeFlags.DISABLE_SANITIZED_HTML_CONTENT_IDENTITY_CHECK) {
      return sanitizedHtmlContentSymbol in object;
    }
    return sanitizedContentToString.has(object);
  }
  function getSanitizedContent(object) {
    if (lwcRuntimeFlags.DISABLE_SANITIZED_HTML_CONTENT_IDENTITY_CHECK) {
      return object[sanitizedHtmlContentSymbol];
    }
    return sanitizedContentToString.get(object);
  }
  function createSanitizedHtmlContent(sanitizedString) {
    const wrapper = create(null, {
      [sanitizedHtmlContentSymbol]: {
        value: sanitizedString,
        configurable: false,
        writable: false
      }
    });
    sanitizedContentToString.set(wrapper, sanitizedString);
    return wrapper;
  }
  function safelySetProperty(setProperty, elm, key, value) {
    if ((key === "innerHTML" || key === "outerHTML") && !isUndefined$1(value)) {
      if (isSanitizedHtmlContent(value)) {
        setProperty(elm, key, getSanitizedContent(value));
      } else {
        if (false) {
          logWarn(`Cannot set property "${key}". Instead, use lwc:inner-html or lwc:dom-manual.`);
        }
      }
    } else {
      setProperty(elm, key, value);
    }
  }
  var ColonCharCode = 58;
  function patchAttributes(oldVnode, vnode, renderer2) {
    const { data, elm } = vnode;
    const { attrs } = data;
    if (isUndefined$1(attrs)) {
      return;
    }
    const oldAttrs = isNull(oldVnode) ? EmptyObject : oldVnode.data.attrs;
    if (oldAttrs === attrs) {
      return;
    }
    const external = "external" in data ? data.external : false;
    const { setAttribute, removeAttribute, setProperty } = renderer2;
    for (const key in attrs) {
      const cur = attrs[key];
      const old = oldAttrs[key];
      if (old !== cur) {
        let propName;
        if (external && (propName = kebabCaseToCamelCase(key)) in elm) {
          safelySetProperty(setProperty, elm, propName, cur);
        } else if (StringCharCodeAt.call(key, 3) === ColonCharCode) {
          setAttribute(elm, key, cur, XML_NAMESPACE);
        } else if (StringCharCodeAt.call(key, 5) === ColonCharCode) {
          setAttribute(elm, key, cur, XLINK_NAMESPACE);
        } else if (isNull(cur) || isUndefined$1(cur)) {
          removeAttribute(elm, key);
        } else {
          setAttribute(elm, key, cur);
        }
      }
    }
  }
  function patchSlotAssignment(oldVnode, vnode, renderer2) {
    const { slotAssignment } = vnode;
    if (oldVnode?.slotAssignment === slotAssignment) {
      return;
    }
    const { elm } = vnode;
    const { setAttribute, removeAttribute } = renderer2;
    if (isUndefined$1(slotAssignment) || isNull(slotAssignment)) {
      removeAttribute(elm, "slot");
    } else {
      setAttribute(elm, "slot", slotAssignment);
    }
  }
  function isLiveBindingProp(sel, key) {
    return sel === "input" && (key === "value" || key === "checked");
  }
  function patchProps(oldVnode, vnode, renderer2) {
    const { props } = vnode.data;
    if (isUndefined$1(props)) {
      return;
    }
    let oldProps;
    if (!isNull(oldVnode)) {
      oldProps = oldVnode.data.props;
      if (oldProps === props) {
        return;
      }
      if (isUndefined$1(oldProps)) {
        oldProps = EmptyObject;
      }
    }
    const isFirstPatch = isNull(oldVnode);
    const { elm, sel } = vnode;
    const { getProperty, setProperty } = renderer2;
    for (const key in props) {
      const cur = props[key];
      if (isFirstPatch || cur !== (isLiveBindingProp(sel, key) ? getProperty(elm, key) : oldProps[key]) || !(key in oldProps)) {
        if (false) {
          if (!(key in elm)) {
            logWarn(`Unknown public property "${key}" of element <${elm.tagName.toLowerCase()}>. This is either a typo on the corresponding attribute "${htmlPropertyToAttribute(key)}", or the attribute does not exist in this browser or DOM implementation.`);
          }
        }
        safelySetProperty(setProperty, elm, key, cur);
      }
    }
  }
  var classNameToClassMap = create(null);
  function getMapFromClassName(className) {
    if (isUndefined$1(className) || isNull(className) || className === "") {
      return EmptyObject;
    }
    className = isString(className) ? className : className + "";
    let map = classNameToClassMap[className];
    if (map) {
      return map;
    }
    map = create(null);
    let start2 = 0;
    let o;
    const len = className.length;
    for (o = 0; o < len; o++) {
      if (StringCharCodeAt.call(className, o) === SPACE_CHAR) {
        if (o > start2) {
          map[StringSlice.call(className, start2, o)] = true;
        }
        start2 = o + 1;
      }
    }
    if (o > start2) {
      map[StringSlice.call(className, start2, o)] = true;
    }
    classNameToClassMap[className] = map;
    if (false) {
      freeze(map);
    }
    return map;
  }
  function patchClassAttribute(oldVnode, vnode, renderer2) {
    const { elm, data: { className: newClass } } = vnode;
    const oldClass = isNull(oldVnode) ? void 0 : oldVnode.data.className;
    if (oldClass === newClass) {
      return;
    }
    const newClassMap = getMapFromClassName(newClass);
    const oldClassMap = getMapFromClassName(oldClass);
    if (oldClassMap === newClassMap) {
      return;
    }
    const { getClassList } = renderer2;
    const classList = getClassList(elm);
    let name;
    for (name in oldClassMap) {
      if (isUndefined$1(newClassMap[name])) {
        classList.remove(name);
      }
    }
    for (name in newClassMap) {
      if (isUndefined$1(oldClassMap[name])) {
        classList.add(name);
      }
    }
  }
  function patchStyleAttribute(oldVnode, vnode, renderer2, owner) {
    const { elm, data: { style: newStyle } } = vnode;
    if (false) {
      if (!isNull(newStyle) && !isUndefined$1(newStyle) && !isString(newStyle)) {
        logError(`Invalid 'style' attribute passed to <${elm.tagName.toLowerCase()}> is ignored. This attribute must be a string value.`, owner);
      }
    }
    const oldStyle = isNull(oldVnode) ? void 0 : oldVnode.data.style;
    if (oldStyle === newStyle) {
      return;
    }
    const { setAttribute, removeAttribute } = renderer2;
    if (!isString(newStyle) || newStyle === "") {
      removeAttribute(elm, "style");
    } else {
      setAttribute(elm, "style", newStyle);
    }
  }
  function applyEventListeners(vnode, renderer2) {
    const { elm, data } = vnode;
    const { on } = data;
    if (isUndefined$1(on)) {
      return;
    }
    const { addEventListener } = renderer2;
    for (const name in on) {
      const handler = on[name];
      addEventListener(elm, name, handler);
    }
  }
  function patchDynamicEventListeners(oldVnode, vnode, renderer2, owner) {
    const { elm, data: { dynamicOn, dynamicOnRaw }, sel } = vnode;
    const oldDynamicOn = oldVnode?.data?.dynamicOn ?? EmptyObject;
    const newDynamicOn = dynamicOn ?? EmptyObject;
    const isObjectSame = oldVnode?.data?.dynamicOnRaw === dynamicOnRaw;
    const { addEventListener, removeEventListener } = renderer2;
    const attachedEventListeners = getAttachedEventListeners(owner, elm);
    for (const eventType in oldDynamicOn) {
      if (!(eventType in newDynamicOn)) {
        if (isObjectSame && false) {
          logError(`Detected mutation of property '${eventType}' in the object passed to lwc:on for <${sel}>. Reusing the same object with modified properties is prohibited. Please pass a new object instead.`, owner);
        }
        const attachedEventListener = attachedEventListeners[eventType];
        removeEventListener(elm, eventType, attachedEventListener);
        attachedEventListeners[eventType] = void 0;
      }
    }
    for (const eventType in newDynamicOn) {
      const typeExistsInOld = eventType in oldDynamicOn;
      const newCallback = newDynamicOn[eventType];
      if (typeExistsInOld && oldDynamicOn[eventType] === newCallback) {
        continue;
      }
      if (isObjectSame && false) {
        logError(`Detected mutation of property '${eventType}' in the object passed to lwc:on for <${sel}>. Reusing the same object with modified properties is prohibited. Please pass a new object instead.`, owner);
      }
      if (typeExistsInOld) {
        const attachedEventListener = attachedEventListeners[eventType];
        removeEventListener(elm, eventType, attachedEventListener);
      }
      const newBoundEventListener = bindEventListener(owner, newCallback);
      addEventListener(elm, eventType, newBoundEventListener);
      attachedEventListeners[eventType] = newBoundEventListener;
    }
  }
  function getAttachedEventListeners(vm, elm) {
    let attachedEventListeners = vm.attachedEventListeners.get(elm);
    if (isUndefined$1(attachedEventListeners)) {
      attachedEventListeners = {};
      vm.attachedEventListeners.set(elm, attachedEventListeners);
    }
    return attachedEventListeners;
  }
  function bindEventListener(vm, fn) {
    return function(event) {
      invokeEventListener(vm, fn, vm.component, event);
    };
  }
  function applyStaticClassAttribute(vnode, renderer2) {
    const { elm, data: { classMap } } = vnode;
    if (isUndefined$1(classMap)) {
      return;
    }
    const { getClassList } = renderer2;
    const classList = getClassList(elm);
    for (const name in classMap) {
      classList.add(name);
    }
  }
  function applyStaticStyleAttribute(vnode, renderer2) {
    const { elm, data: { styleDecls } } = vnode;
    if (isUndefined$1(styleDecls)) {
      return;
    }
    const { setCSSStyleProperty } = renderer2;
    for (let i2 = 0; i2 < styleDecls.length; i2++) {
      const [prop, value, important] = styleDecls[i2];
      setCSSStyleProperty(elm, prop, value, important);
    }
  }
  function applyRefs(vnode, owner) {
    const { data } = vnode;
    const { ref } = data;
    if (isUndefined$1(ref)) {
      return;
    }
    if (false) {
      throw new Error("refVNodes must be defined when setting a ref");
    }
    const refVNodes = owner.refVNodes;
    refVNodes[ref] = vnode;
  }
  function patchTextVNode(n1, n2, renderer2) {
    n2.elm = n1.elm;
    if (n2.text !== n1.text) {
      updateTextContent$1(n2, renderer2);
    }
  }
  function patchTextVStaticPart(n1, n2, renderer2) {
    if (isNull(n1) || n2.text !== n1.text) {
      updateTextContent$1(n2, renderer2);
    }
  }
  function updateTextContent$1(vnode, renderer2) {
    const { elm, text } = vnode;
    const { setText } = renderer2;
    if (false) {
      unlockDomMutation();
    }
    setText(elm, text);
    if (false) {
      lockDomMutation();
    }
  }
  function traverseAndSetElements(root, parts, renderer2) {
    const numParts = parts.length;
    if (numParts === 1) {
      const firstPart = parts[0];
      if (firstPart.partId === 0) {
        firstPart.elm = root;
        return;
      }
    }
    const partIdsToParts = /* @__PURE__ */ new Map();
    for (const staticPart of parts) {
      partIdsToParts.set(staticPart.partId, staticPart);
    }
    const { nextSibling, getFirstChild, getParentNode } = renderer2;
    let numFoundParts = 0;
    let partId = -1;
    function assertNotRoot(node2) {
      if (false) {
        assert2.isFalse(node2 === root, `Reached the root without finding all parts. Found ${numFoundParts}, needed ${numParts}.`);
      }
    }
    let node = root;
    while (!isNull(node)) {
      partId++;
      const part = partIdsToParts.get(partId);
      if (!isUndefined$1(part)) {
        part.elm = node;
        numFoundParts++;
        if (numFoundParts === numParts) {
          return;
        }
      }
      const child = getFirstChild(node);
      if (!isNull(child)) {
        node = child;
      } else {
        let sibling;
        while (isNull(sibling = nextSibling(node))) {
          assertNotRoot(node);
          node = getParentNode(node);
        }
        assertNotRoot(node);
        node = sibling;
      }
    }
    if (false) {
      assert2.isTrue(numFoundParts === numParts, `Should have found all parts by now. Found ${numFoundParts}, needed ${numParts}.`);
    }
  }
  function mountStaticParts(root, vnode, renderer2) {
    const { parts, owner } = vnode;
    if (isUndefined$1(parts)) {
      return;
    }
    traverseAndSetElements(root, parts, renderer2);
    for (const part of parts) {
      if (isVStaticPartElement(part)) {
        applyEventListeners(part, renderer2);
        applyRefs(part, owner);
        patchAttributes(null, part, renderer2);
        patchClassAttribute(null, part, renderer2);
        patchStyleAttribute(null, part, renderer2, owner);
      } else {
        if (false) {
          throw new Error(`LWC internal error, encountered unknown static part type: ${part.type}`);
        }
        patchTextVStaticPart(null, part, renderer2);
      }
    }
  }
  function patchStaticParts(n1, n2, renderer2) {
    const { parts: currParts, owner: currPartsOwner } = n2;
    if (isUndefined$1(currParts)) {
      return;
    }
    const { parts: prevParts } = n1;
    if (false) {
      assert2.isTrue(currParts.length === prevParts?.length, "Expected static parts to be the same for the same element. This is an error with the LWC framework itself.");
    }
    for (let i2 = 0; i2 < currParts.length; i2++) {
      const prevPart = prevParts[i2];
      const part = currParts[i2];
      part.elm = prevPart.elm;
      if (false) {
        throw new Error(`LWC internal error, static part types do not match. Previous type was ${prevPart.type} and current type is ${part.type}`);
      }
      if (isVStaticPartElement(part)) {
        applyRefs(part, currPartsOwner);
        patchAttributes(prevPart, part, renderer2);
        patchClassAttribute(prevPart, part, renderer2);
        patchStyleAttribute(prevPart, part, renderer2, currPartsOwner);
      } else {
        patchTextVStaticPart(null, part, renderer2);
      }
    }
  }
  function patchChildren(c1, c2, parent, renderer2) {
    if (hasDynamicChildren(c2)) {
      updateDynamicChildren(c1, c2, parent, renderer2);
    } else {
      updateStaticChildren(c1, c2, parent, renderer2);
    }
  }
  function patch(n1, n2, parent, renderer2) {
    if (n1 === n2) {
      return;
    }
    if (false) {
      if (!isSameVnode(n1, n2) && // Currently the only scenario when patch does not receive the same vnodes are for
      // dynamic components. When a dynamic component's constructor changes, the value of its
      // tag name (sel) will be different. The engine will unmount the previous element
      // and mount the new one using the new constructor in patchCustomElement.
      !(isVCustomElement(n1) && isVCustomElement(n2))) {
        throw new Error("Expected these VNodes to be the same: " + JSON.stringify({ sel: n1.sel, key: n1.key }) + ", " + JSON.stringify({ sel: n2.sel, key: n2.key }));
      }
    }
    switch (n2.type) {
      case 0:
        patchTextVNode(n1, n2, renderer2);
        break;
      case 1:
        patchComment(n1, n2, renderer2);
        break;
      case 4:
        patchStatic(n1, n2, renderer2);
        break;
      case 5:
        patchFragment(n1, n2, parent, renderer2);
        break;
      case 2:
        patchElement(n1, n2, n2.data.renderer ?? renderer2);
        break;
      case 3:
        patchCustomElement(n1, n2, parent, n2.data.renderer ?? renderer2);
        break;
    }
  }
  function mount(node, parent, renderer2, anchor) {
    switch (node.type) {
      case 0:
        mountText(node, parent, anchor, renderer2);
        break;
      case 1:
        mountComment(node, parent, anchor, renderer2);
        break;
      case 4:
        mountStatic(node, parent, anchor, renderer2);
        break;
      case 5:
        mountFragment(node, parent, anchor, renderer2);
        break;
      case 2:
        mountElement(node, parent, anchor, node.data.renderer ?? renderer2);
        break;
      case 3:
        mountCustomElement(node, parent, anchor, node.data.renderer ?? renderer2);
        break;
    }
  }
  function mountText(vnode, parent, anchor, renderer2) {
    const { owner } = vnode;
    const { createText } = renderer2;
    const textNode = vnode.elm = createText(vnode.text);
    linkNodeToShadow(textNode, owner, renderer2);
    insertNode(textNode, parent, anchor, renderer2);
  }
  function patchComment(n1, n2, renderer2) {
    n2.elm = n1.elm;
    if (n2.text !== n1.text) {
      updateTextContent$1(n2, renderer2);
    }
  }
  function mountComment(vnode, parent, anchor, renderer2) {
    const { owner } = vnode;
    const { createComment } = renderer2;
    const commentNode = vnode.elm = createComment(vnode.text);
    linkNodeToShadow(commentNode, owner, renderer2);
    insertNode(commentNode, parent, anchor, renderer2);
  }
  function mountFragment(vnode, parent, anchor, renderer2) {
    const { children } = vnode;
    mountVNodes(children, parent, renderer2, anchor);
    vnode.elm = vnode.leading.elm;
  }
  function patchFragment(n1, n2, parent, renderer2) {
    const { children, stable } = n2;
    if (stable) {
      updateStaticChildren(n1.children, children, parent, renderer2);
    } else {
      updateDynamicChildren(n1.children, children, parent, renderer2);
    }
    n2.elm = n2.leading.elm;
  }
  function mountElement(vnode, parent, anchor, renderer2) {
    const { sel, owner, data: { svg } } = vnode;
    const { createElement: createElement2 } = renderer2;
    const namespace = isTrue(svg) ? SVG_NAMESPACE : void 0;
    const elm = vnode.elm = createElement2(sel, namespace);
    linkNodeToShadow(elm, owner, renderer2);
    applyStyleScoping(elm, owner, renderer2);
    applyDomManual(elm, vnode);
    applyElementRestrictions(elm, vnode);
    patchElementPropsAndAttrsAndRefs$1(null, vnode, renderer2);
    insertNode(elm, parent, anchor, renderer2);
    mountVNodes(vnode.children, elm, renderer2, null);
  }
  function patchStatic(n1, n2, renderer2) {
    n2.elm = n1.elm;
    patchSlotAssignment(n1, n2, renderer2);
    patchStaticParts(n1, n2, renderer2);
  }
  function patchElement(n1, n2, renderer2) {
    const elm = n2.elm = n1.elm;
    patchElementPropsAndAttrsAndRefs$1(n1, n2, renderer2);
    patchChildren(n1.children, n2.children, elm, renderer2);
  }
  function mountStatic(vnode, parent, anchor, renderer2) {
    const { owner } = vnode;
    const { cloneNode, isSyntheticShadowDefined } = renderer2;
    const elm = vnode.elm = cloneNode(vnode.fragment, true);
    linkNodeToShadow(elm, owner, renderer2);
    applyElementRestrictions(elm, vnode);
    const { renderMode, shadowMode } = owner;
    if (isSyntheticShadowDefined) {
      if (shadowMode === 1 || renderMode === 0) {
        elm[KEY__SHADOW_STATIC] = true;
      }
    }
    patchSlotAssignment(null, vnode, renderer2);
    mountStaticParts(elm, vnode, renderer2);
    insertNode(elm, parent, anchor, renderer2);
  }
  function mountCustomElement(vnode, parent, anchor, renderer2) {
    const { sel, owner, ctor } = vnode;
    const { createCustomElement: createCustomElement2 } = renderer2;
    let vm;
    const upgradeCallback = (elm2) => {
      vm = createViewModelHook(elm2, vnode, renderer2);
    };
    const normalizedTagname = sel.toLowerCase();
    const useNativeLifecycle = !lwcRuntimeFlags.DISABLE_NATIVE_CUSTOM_ELEMENT_LIFECYCLE;
    const isFormAssociated = shouldBeFormAssociated(ctor);
    const elm = createCustomElement2(normalizedTagname, upgradeCallback, useNativeLifecycle, isFormAssociated);
    vnode.elm = elm;
    vnode.vm = vm;
    linkNodeToShadow(elm, owner, renderer2);
    applyStyleScoping(elm, owner, renderer2);
    if (vm) {
      allocateChildren(vnode, vm);
    }
    patchElementPropsAndAttrsAndRefs$1(null, vnode, renderer2);
    insertNode(elm, parent, anchor, renderer2);
    if (vm) {
      {
        if (!useNativeLifecycle) {
          if (false) {
            assert2.isTrue(vm.state === 0, `${vm} cannot be recycled.`);
          }
          runConnectedCallback(vm);
        }
      }
    }
    mountVNodes(vnode.children, elm, renderer2, null);
    if (vm) {
      appendVM(vm);
    }
  }
  function patchCustomElement(n1, n2, parent, renderer2) {
    if (n1.ctor !== n2.ctor) {
      const anchor = renderer2.nextSibling(n1.elm);
      unmount(n1, parent, renderer2, true);
      mountCustomElement(n2, parent, anchor, renderer2);
    } else {
      const elm = n2.elm = n1.elm;
      const vm = n2.vm = n1.vm;
      patchElementPropsAndAttrsAndRefs$1(n1, n2, renderer2);
      if (!isUndefined$1(vm)) {
        allocateChildren(n2, vm);
        const { shadowMode, renderMode } = vm;
        if (shadowMode == 0 && renderMode !== 0 && hasDynamicChildren(n1.children)) {
          markAsDynamicChildren(n2.children);
        }
      }
      patchChildren(n1.children, n2.children, elm, renderer2);
      if (!isUndefined$1(vm)) {
        rerenderVM(vm);
      }
    }
  }
  function mountVNodes(vnodes, parent, renderer2, anchor, start2 = 0, end2 = vnodes.length) {
    for (; start2 < end2; ++start2) {
      const vnode = vnodes[start2];
      if (isVNode(vnode)) {
        mount(vnode, parent, renderer2, anchor);
      }
    }
  }
  function unmount(vnode, parent, renderer2, doRemove = false) {
    const { type, elm, sel } = vnode;
    if (doRemove && type !== 5) {
      removeNode(elm, parent, renderer2);
    }
    switch (type) {
      case 5: {
        unmountVNodes(vnode.children, parent, renderer2, doRemove);
        break;
      }
      case 2: {
        const shouldRemoveChildren = sel === "slot" && vnode.owner.shadowMode === 1;
        unmountVNodes(vnode.children, elm, renderer2, shouldRemoveChildren);
        break;
      }
      case 3: {
        const { vm } = vnode;
        if (!isUndefined$1(vm)) {
          removeVM(vm);
        }
      }
    }
  }
  function unmountVNodes(vnodes, parent, renderer2, doRemove = false, start2 = 0, end2 = vnodes.length) {
    for (; start2 < end2; ++start2) {
      const ch = vnodes[start2];
      if (isVNode(ch)) {
        unmount(ch, parent, renderer2, doRemove);
      }
    }
  }
  function isVNode(vnode) {
    return vnode != null;
  }
  function linkNodeToShadow(elm, owner, renderer2) {
    const { renderRoot, renderMode, shadowMode } = owner;
    const { isSyntheticShadowDefined } = renderer2;
    if (isSyntheticShadowDefined) {
      if (shadowMode === 1 || renderMode === 0) {
        elm[KEY__SHADOW_RESOLVER] = renderRoot[KEY__SHADOW_RESOLVER];
      }
    }
  }
  function insertFragmentOrNode(vnode, parent, anchor, renderer2) {
    if (false) {
      unlockDomMutation();
    }
    if (isVFragment(vnode)) {
      const children = vnode.children;
      for (let i2 = 0; i2 < children.length; i2 += 1) {
        const child = children[i2];
        if (!isNull(child)) {
          renderer2.insert(child.elm, parent, anchor);
        }
      }
    } else {
      renderer2.insert(vnode.elm, parent, anchor);
    }
    if (false) {
      lockDomMutation();
    }
  }
  function insertNode(node, parent, anchor, renderer2) {
    if (false) {
      unlockDomMutation();
    }
    renderer2.insert(node, parent, anchor);
    if (false) {
      lockDomMutation();
    }
  }
  function removeNode(node, parent, renderer2) {
    if (false) {
      unlockDomMutation();
    }
    renderer2.remove(node, parent);
    if (false) {
      lockDomMutation();
    }
  }
  function patchElementPropsAndAttrsAndRefs$1(oldVnode, vnode, renderer2) {
    if (isNull(oldVnode)) {
      applyEventListeners(vnode, renderer2);
      applyStaticClassAttribute(vnode, renderer2);
      applyStaticStyleAttribute(vnode, renderer2);
    }
    const { owner } = vnode;
    patchDynamicEventListeners(oldVnode, vnode, renderer2, owner);
    patchClassAttribute(oldVnode, vnode, renderer2);
    patchStyleAttribute(oldVnode, vnode, renderer2, owner);
    patchAttributes(oldVnode, vnode, renderer2);
    patchProps(oldVnode, vnode, renderer2);
    patchSlotAssignment(oldVnode, vnode, renderer2);
    applyRefs(vnode, owner);
  }
  function applyStyleScoping(elm, owner, renderer2) {
    const { getClassList } = renderer2;
    const scopeToken = getScopeTokenClass(owner);
    if (!isNull(scopeToken)) {
      if (!isValidScopeToken(scopeToken)) {
        throw new Error("stylesheet token must be a valid string");
      }
      getClassList(elm).add(scopeToken);
    }
    const { stylesheetToken: syntheticToken } = owner.context;
    if (owner.shadowMode === 1) {
      if (!isUndefined$1(syntheticToken)) {
        elm.$shadowToken$ = syntheticToken;
      }
    }
  }
  function applyDomManual(elm, vnode) {
    const { owner, data: { context } } = vnode;
    if (owner.shadowMode === 1 && context?.lwc?.dom === "manual") {
      elm.$domManual$ = true;
    }
  }
  function applyElementRestrictions(elm, vnode) {
    if (false) {
      const isSynthetic = vnode.owner.shadowMode === 1;
      const isPortal = vnode.type === 2 && vnode.data.context?.lwc?.dom === "manual";
      const isLight = vnode.owner.renderMode === 0;
      patchElementWithRestrictions(elm, {
        isPortal,
        isLight,
        isSynthetic
      });
    }
  }
  function allocateChildren(vnode, vm) {
    const children = vnode.aChildren || vnode.children;
    const { renderMode, shadowMode } = vm;
    if (false) {
      if (renderMode !== 0 && ArraySome.call(children, (child) => !isNull(child) && isVScopedSlotFragment(child))) {
        logError(`Invalid usage of 'lwc:slot-data' on ${getComponentTag(vm)} tag. Scoped slot content can only be passed to a light dom child.`);
      }
    }
    const allocatedChildren = flattenFragmentsInChildren(children);
    vnode.children = allocatedChildren;
    vm.aChildren = allocatedChildren;
    if (shadowMode === 1 || renderMode === 0) {
      allocateInSlot(vm, allocatedChildren, vnode.owner);
      vnode.aChildren = allocatedChildren;
      vnode.children = EmptyArray;
    }
  }
  function flattenFragmentsInChildren(children) {
    const flattenedChildren = [];
    const nodeStack = [];
    let fragmentFound = false;
    for (let i2 = children.length - 1; i2 > -1; i2 -= 1) {
      const child = children[i2];
      ArrayPush$1.call(nodeStack, child);
      fragmentFound = fragmentFound || !!(child && isVFragment(child));
    }
    if (!fragmentFound) {
      return children;
    }
    let currentNode;
    while (!isUndefined$1(currentNode = ArrayPop.call(nodeStack))) {
      if (!isNull(currentNode) && isVFragment(currentNode)) {
        const fChildren = currentNode.children;
        for (let i2 = fChildren.length - 2; i2 > 0; i2 -= 1) {
          ArrayPush$1.call(nodeStack, fChildren[i2]);
        }
      } else {
        ArrayPush$1.call(flattenedChildren, currentNode);
      }
    }
    markAsDynamicChildren(flattenedChildren);
    return flattenedChildren;
  }
  function createViewModelHook(elm, vnode, renderer2) {
    let vm = getAssociatedVMIfPresent(elm);
    if (!isUndefined$1(vm)) {
      return vm;
    }
    const { sel, mode, ctor, owner } = vnode;
    vm = createVM(elm, ctor, renderer2, {
      mode,
      owner,
      tagName: sel
    });
    if (false) {
      assert2.isTrue(isArray$1(vnode.children), `Invalid vnode for a custom element, it must have children defined.`);
    }
    return vm;
  }
  function allocateInSlot(vm, children, owner) {
    const { cmpSlots: { slotAssignments: oldSlotsMapping } } = vm;
    const cmpSlotsMapping = create(null);
    for (let i2 = 0, len = children.length; i2 < len; i2 += 1) {
      const vnode = children[i2];
      if (isNull(vnode)) {
        continue;
      }
      let slotName = "";
      if (isVBaseElement(vnode) || isVStatic(vnode)) {
        slotName = vnode.slotAssignment ?? "";
      } else if (isVScopedSlotFragment(vnode)) {
        slotName = vnode.slotName;
      }
      const normalizedSlotName = "" + slotName;
      const vnodes = cmpSlotsMapping[normalizedSlotName] = cmpSlotsMapping[normalizedSlotName] || [];
      ArrayPush$1.call(vnodes, vnode);
    }
    vm.cmpSlots = { owner, slotAssignments: cmpSlotsMapping };
    if (isFalse(vm.isDirty)) {
      const oldKeys = keys(oldSlotsMapping);
      if (oldKeys.length !== keys(cmpSlotsMapping).length) {
        markComponentAsDirty(vm);
        return;
      }
      for (let i2 = 0, len = oldKeys.length; i2 < len; i2 += 1) {
        const key = oldKeys[i2];
        if (isUndefined$1(cmpSlotsMapping[key]) || oldSlotsMapping[key].length !== cmpSlotsMapping[key].length) {
          markComponentAsDirty(vm);
          return;
        }
        const oldVNodes = oldSlotsMapping[key];
        const vnodes = cmpSlotsMapping[key];
        for (let j = 0, a = cmpSlotsMapping[key].length; j < a; j += 1) {
          if (oldVNodes[j] !== vnodes[j]) {
            markComponentAsDirty(vm);
            return;
          }
        }
      }
    }
  }
  var DynamicChildren = /* @__PURE__ */ new WeakSet();
  function markAsDynamicChildren(children) {
    DynamicChildren.add(children);
  }
  function hasDynamicChildren(children) {
    return DynamicChildren.has(children);
  }
  function createKeyToOldIdx(children, beginIdx, endIdx) {
    const map = {};
    for (let j = beginIdx; j <= endIdx; ++j) {
      const ch = children[j];
      if (isVNode(ch)) {
        const { key } = ch;
        if (key !== void 0) {
          map[key] = j;
        }
      }
    }
    return map;
  }
  function updateDynamicChildren(oldCh, newCh, parent, renderer2) {
    let oldStartIdx = 0;
    let newStartIdx = 0;
    let oldEndIdx = oldCh.length - 1;
    let oldStartVnode = oldCh[0];
    let oldEndVnode = oldCh[oldEndIdx];
    const newChEnd = newCh.length - 1;
    let newEndIdx = newChEnd;
    let newStartVnode = newCh[0];
    let newEndVnode = newCh[newEndIdx];
    let oldKeyToIdx;
    let idxInOld;
    let elmToMove;
    let before;
    let clonedOldCh = false;
    while (oldStartIdx <= oldEndIdx && newStartIdx <= newEndIdx) {
      if (!isVNode(oldStartVnode)) {
        oldStartVnode = oldCh[++oldStartIdx];
      } else if (!isVNode(oldEndVnode)) {
        oldEndVnode = oldCh[--oldEndIdx];
      } else if (!isVNode(newStartVnode)) {
        newStartVnode = newCh[++newStartIdx];
      } else if (!isVNode(newEndVnode)) {
        newEndVnode = newCh[--newEndIdx];
      } else if (isSameVnode(oldStartVnode, newStartVnode)) {
        patch(oldStartVnode, newStartVnode, parent, renderer2);
        oldStartVnode = oldCh[++oldStartIdx];
        newStartVnode = newCh[++newStartIdx];
      } else if (isSameVnode(oldEndVnode, newEndVnode)) {
        patch(oldEndVnode, newEndVnode, parent, renderer2);
        oldEndVnode = oldCh[--oldEndIdx];
        newEndVnode = newCh[--newEndIdx];
      } else if (isSameVnode(oldStartVnode, newEndVnode)) {
        patch(oldStartVnode, newEndVnode, parent, renderer2);
        let anchor;
        if (isVFragment(oldEndVnode)) {
          anchor = renderer2.nextSibling(oldEndVnode.trailing.elm);
        } else {
          anchor = renderer2.nextSibling(oldEndVnode.elm);
        }
        insertFragmentOrNode(oldStartVnode, parent, anchor, renderer2);
        oldStartVnode = oldCh[++oldStartIdx];
        newEndVnode = newCh[--newEndIdx];
      } else if (isSameVnode(oldEndVnode, newStartVnode)) {
        patch(oldEndVnode, newStartVnode, parent, renderer2);
        insertFragmentOrNode(newStartVnode, parent, oldStartVnode.elm, renderer2);
        oldEndVnode = oldCh[--oldEndIdx];
        newStartVnode = newCh[++newStartIdx];
      } else {
        if (oldKeyToIdx === void 0) {
          oldKeyToIdx = createKeyToOldIdx(oldCh, oldStartIdx, oldEndIdx);
        }
        idxInOld = oldKeyToIdx[newStartVnode.key];
        if (isUndefined$1(idxInOld)) {
          mount(newStartVnode, parent, renderer2, oldStartVnode.elm);
          newStartVnode = newCh[++newStartIdx];
        } else {
          elmToMove = oldCh[idxInOld];
          if (isVNode(elmToMove)) {
            if (elmToMove.sel !== newStartVnode.sel) {
              mount(newStartVnode, parent, renderer2, oldStartVnode.elm);
            } else {
              patch(elmToMove, newStartVnode, parent, renderer2);
              if (!clonedOldCh) {
                clonedOldCh = true;
                oldCh = [...oldCh];
              }
              oldCh[idxInOld] = void 0;
              insertFragmentOrNode(elmToMove, parent, oldStartVnode.elm, renderer2);
            }
          }
          newStartVnode = newCh[++newStartIdx];
        }
      }
    }
    if (oldStartIdx <= oldEndIdx || newStartIdx <= newEndIdx) {
      if (oldStartIdx > oldEndIdx) {
        let i2 = newEndIdx;
        let n;
        do {
          n = newCh[++i2];
        } while (!isVNode(n) && i2 < newChEnd);
        before = isVNode(n) ? n.elm : null;
        mountVNodes(newCh, parent, renderer2, before, newStartIdx, newEndIdx + 1);
      } else {
        unmountVNodes(oldCh, parent, renderer2, true, oldStartIdx, oldEndIdx + 1);
      }
    }
  }
  function updateStaticChildren(c1, c2, parent, renderer2) {
    const c1Length = c1.length;
    const c2Length = c2.length;
    if (c1Length === 0) {
      mountVNodes(c2, parent, renderer2, null);
      return;
    }
    if (c2Length === 0) {
      unmountVNodes(c1, parent, renderer2, true);
      return;
    }
    let anchor = null;
    for (let i2 = c2Length - 1; i2 >= 0; i2 -= 1) {
      const n1 = c1[i2];
      const n2 = c2[i2];
      if (n2 !== n1) {
        if (isVNode(n1)) {
          if (isVNode(n2)) {
            if (isSameVnode(n1, n2)) {
              patch(n1, n2, parent, renderer2);
              anchor = n2.elm;
            } else {
              unmount(n1, parent, renderer2, true);
              mount(n2, parent, renderer2, anchor);
              anchor = n2.elm;
            }
          } else {
            unmount(n1, parent, renderer2, true);
          }
        } else if (isVNode(n2)) {
          mount(n2, parent, renderer2, anchor);
          anchor = n2.elm;
        }
      }
    }
  }
  var SymbolIterator = Symbol.iterator;
  function addVNodeToChildLWC(vnode) {
    ArrayPush$1.call(getVMBeingRendered().velements, vnode);
  }
  function sp(partId, data, text) {
    const type = isNull(text) ? 1 : 0;
    return {
      type,
      partId,
      data,
      text,
      elm: void 0
      // elm is defined later
    };
  }
  function ssf(slotName, factory) {
    return {
      type: 6,
      factory,
      owner: getVMBeingRendered(),
      elm: void 0,
      sel: "__scoped_slot_fragment__",
      key: void 0,
      slotName
    };
  }
  function st(fragmentFactory, key, parts) {
    const owner = getVMBeingRendered();
    const fragment = fragmentFactory(parts);
    const vnode = {
      type: 4,
      sel: "__static__",
      key,
      elm: void 0,
      fragment,
      owner,
      parts,
      slotAssignment: void 0
    };
    return vnode;
  }
  function fr(key, children, stable) {
    const owner = getVMBeingRendered();
    const useCommentNodes = isAPIFeatureEnabled(5, owner.apiVersion);
    const leading = useCommentNodes ? co("") : t("");
    const trailing = useCommentNodes ? co("") : t("");
    return {
      type: 5,
      sel: "__fragment__",
      key,
      elm: void 0,
      children: [leading, ...children, trailing],
      stable,
      owner,
      leading,
      trailing
    };
  }
  function h(sel, data, children = EmptyArray) {
    const vmBeingRendered2 = getVMBeingRendered();
    if (false) {
      assert2.isTrue(isString(sel), `h() 1st argument sel must be a string.`);
      assert2.isTrue(isObject(data), `h() 2nd argument data must be an object.`);
      assert2.isTrue(isArray$1(children), `h() 3rd argument children must be an array.`);
      assert2.isTrue("key" in data, ` <${sel}> "key" attribute is invalid or missing for ${vmBeingRendered2}. Key inside iterator is either undefined or null.`);
      assert2.isFalse(data.className && data.classMap, `vnode.data.className and vnode.data.classMap ambiguous declaration.`);
      assert2.isFalse(data.styleDecls && data.style, `vnode.data.styleDecls and vnode.data.style ambiguous declaration.`);
      forEach.call(children, (childVnode) => {
        if (childVnode != null) {
          assert2.isTrue("type" in childVnode && "sel" in childVnode && "elm" in childVnode && "key" in childVnode, `${childVnode} is not a vnode.`);
        }
      });
    }
    const { key, slotAssignment } = data;
    const vnode = {
      type: 2,
      sel,
      data,
      children,
      elm: void 0,
      key,
      owner: vmBeingRendered2,
      slotAssignment
    };
    return vnode;
  }
  function ti(value) {
    const shouldNormalize = value > 0 && !(isTrue(value) || isFalse(value));
    if (false) {
      const vmBeingRendered2 = getVMBeingRendered();
      if (shouldNormalize) {
        logError(`Invalid tabindex value \`${toString(value)}\` in template for ${vmBeingRendered2}. This attribute must be set to 0 or -1.`, vmBeingRendered2);
      }
    }
    return shouldNormalize ? 0 : value;
  }
  function s(slotName, data, children, slotset) {
    if (false) {
      assert2.isTrue(isString(slotName), `s() 1st argument slotName must be a string.`);
      assert2.isTrue(isObject(data), `s() 2nd argument data must be an object.`);
      assert2.isTrue(isArray$1(children), `h() 3rd argument children must be an array.`);
    }
    const vmBeingRendered2 = getVMBeingRendered();
    const { renderMode, apiVersion } = vmBeingRendered2;
    if (!isUndefined$1(slotset) && !isUndefined$1(slotset.slotAssignments) && !isUndefined$1(slotset.slotAssignments[slotName]) && slotset.slotAssignments[slotName].length !== 0) {
      const newChildren = [];
      const slotAssignments = slotset.slotAssignments[slotName];
      for (let i2 = 0; i2 < slotAssignments.length; i2++) {
        const vnode = slotAssignments[i2];
        if (!isNull(vnode)) {
          const assignedNodeIsScopedSlot = isVScopedSlotFragment(vnode);
          const isScopedSlotElement = !isUndefined$1(data.slotData);
          if (assignedNodeIsScopedSlot !== isScopedSlotElement) {
            if (false) {
              logError(`Mismatched slot types for ${slotName === "" ? "(default)" : slotName} slot. Both parent and child component must use standard type or scoped type for a given slot.`, slotset.owner);
            }
            continue;
          }
          if (assignedNodeIsScopedSlot) {
            setVMBeingRendered(slotset.owner);
            try {
              const { tro } = slotset.owner;
              tro.observe(() => {
                ArrayPush$1.call(newChildren, vnode.factory(data.slotData, data.key));
              });
            } finally {
              setVMBeingRendered(vmBeingRendered2);
            }
          } else {
            let clonedVNode;
            if (renderMode === 0 && isAPIFeatureEnabled(6, apiVersion) && (isVBaseElement(vnode) || isVStatic(vnode)) && vnode.slotAssignment !== data.slotAssignment) {
              clonedVNode = { ...vnode, slotAssignment: data.slotAssignment };
              if (isVCustomElement(vnode)) {
                addVNodeToChildLWC(clonedVNode);
              }
            }
            ArrayPush$1.call(newChildren, clonedVNode ?? vnode);
          }
        }
      }
      children = newChildren;
    }
    const { shadowMode } = vmBeingRendered2;
    if (renderMode === 0) {
      if (isAPIFeatureEnabled(2, apiVersion)) {
        return fr(data.key, children, 0);
      } else {
        sc(children);
        return children;
      }
    }
    if (shadowMode === 1) {
      sc(children);
    }
    return h("slot", data, children);
  }
  function c(sel, Ctor, data, children = EmptyArray) {
    const vmBeingRendered2 = getVMBeingRendered();
    if (false) {
      assert2.isTrue(isString(sel), `c() 1st argument sel must be a string.`);
      assert2.isTrue(isFunction$1(Ctor), `c() 2nd argument Ctor must be a function.`);
      assert2.isTrue(isObject(data), `c() 3nd argument data must be an object.`);
      assert2.isTrue(arguments.length === 3 || isArray$1(children), `c() 4nd argument data must be an array.`);
      assert2.isFalse(data.className && data.classMap, `vnode.data.className and vnode.data.classMap ambiguous declaration.`);
      assert2.isFalse(data.styleDecls && data.style, `vnode.data.styleDecls and vnode.data.style ambiguous declaration.`);
      if (data.style && !isString(data.style)) {
        logError(`Invalid 'style' attribute passed to <${sel}> is ignored. This attribute must be a string value.`, vmBeingRendered2);
      }
      if (arguments.length === 4) {
        forEach.call(children, (childVnode) => {
          if (childVnode != null) {
            assert2.isTrue("type" in childVnode && "sel" in childVnode && "elm" in childVnode && "key" in childVnode, `${childVnode} is not a vnode.`);
          }
        });
      }
    }
    const { key, slotAssignment } = data;
    const vnode = {
      type: 3,
      sel,
      data,
      children,
      elm: void 0,
      key,
      slotAssignment,
      ctor: Ctor,
      owner: vmBeingRendered2,
      mode: "open",
      // TODO [#1294]: this should be defined in Ctor
      aChildren: void 0,
      vm: void 0
    };
    addVNodeToChildLWC(vnode);
    return vnode;
  }
  function i(iterable, factory) {
    const list = [];
    sc(list);
    const vmBeingRendered2 = getVMBeingRendered();
    if (isUndefined$1(iterable) || isNull(iterable)) {
      if (false) {
        logError(`Invalid template iteration for value \`${toString(iterable)}\` in ${vmBeingRendered2}. It must be an array-like object.`, vmBeingRendered2);
      }
      return list;
    }
    if (false) {
      assert2.isFalse(isUndefined$1(iterable[SymbolIterator]), `Invalid template iteration for value \`${toString(iterable)}\` in ${vmBeingRendered2}. It must be an array-like object.`);
    }
    const iterator = iterable[SymbolIterator]();
    if (false) {
      assert2.isTrue(iterator && isFunction$1(iterator.next), `Invalid iterator function for "${toString(iterable)}" in ${vmBeingRendered2}.`);
    }
    let next = iterator.next();
    let j = 0;
    let { value, done: last } = next;
    let keyMap;
    let iterationError;
    if (false) {
      keyMap = create(null);
    }
    while (last === false) {
      next = iterator.next();
      last = next.done;
      const vnode = factory(value, j, j === 0, last === true);
      if (isArray$1(vnode)) {
        ArrayPush$1.apply(list, vnode);
      } else {
        ArrayPush$1.call(list, vnode);
      }
      if (false) {
        const vnodes = isArray$1(vnode) ? vnode : [vnode];
        forEach.call(vnodes, (childVnode) => {
          if (!isNull(childVnode) && (isVBaseElement(childVnode) || isVStatic(childVnode))) {
            const { key } = childVnode;
            const { tagName } = vmBeingRendered2;
            if (isString(key) || isNumber(key)) {
              if (keyMap[key] === 1 && isUndefined$1(iterationError)) {
                iterationError = `Duplicated "key" attribute value in "<${tagName}>" for item number ${j}. A key with value "${key}" appears more than once in the iteration. Key values must be unique numbers or strings.`;
              }
              keyMap[key] = 1;
            } else if (isUndefined$1(iterationError)) {
              iterationError = `Invalid "key" attribute value in "<${tagName}>" for item number ${j}. Set a unique "key" value on all iterated child elements.`;
            }
          }
        });
      }
      j += 1;
      value = next.value;
    }
    if (false) {
      if (!isUndefined$1(iterationError)) {
        logError(iterationError, vmBeingRendered2);
      }
    }
    return list;
  }
  function f(items) {
    if (false) {
      assert2.isTrue(isArray$1(items), "flattening api can only work with arrays.");
    }
    const len = items.length;
    const flattened = [];
    sc(flattened);
    for (let j = 0; j < len; j += 1) {
      const item = items[j];
      if (isArray$1(item)) {
        ArrayPush$1.apply(flattened, item);
      } else {
        ArrayPush$1.call(flattened, item);
      }
    }
    return flattened;
  }
  function t(text) {
    return {
      type: 0,
      sel: "__text__",
      text,
      elm: void 0,
      key: void 0,
      owner: getVMBeingRendered()
    };
  }
  function co(text) {
    return {
      type: 1,
      sel: "__comment__",
      text,
      elm: void 0,
      key: void 0,
      owner: getVMBeingRendered()
    };
  }
  function d(value) {
    return value == null ? "" : String(value);
  }
  function b(fn) {
    const vmBeingRendered2 = getVMBeingRendered();
    if (isNull(vmBeingRendered2)) {
      throw new Error();
    }
    const vm = vmBeingRendered2;
    return function(event) {
      invokeEventListener(vm, fn, vm.component, event);
    };
  }
  function k(compilerKey, obj) {
    switch (typeof obj) {
      case "number":
      case "string":
        return compilerKey + ":" + obj;
      case "object":
        if (false) {
          logError(`Invalid key value "${obj}" in ${getVMBeingRendered()}. Key must be a string or number.`);
        }
    }
  }
  function gid(id) {
    const vmBeingRendered2 = getVMBeingRendered();
    if (isUndefined$1(id) || id === "") {
      return id;
    }
    if (isNull(id)) {
      return null;
    }
    const { idx: idx2, shadowMode } = vmBeingRendered2;
    if (shadowMode === 1) {
      return StringReplace.call(id, /\S+/g, (id2) => `${id2}-${idx2}`);
    }
    return id;
  }
  function fid(url) {
    const vmBeingRendered2 = getVMBeingRendered();
    if (isUndefined$1(url) || url === "") {
      return url;
    }
    if (isNull(url)) {
      return null;
    }
    const { idx: idx2, shadowMode } = vmBeingRendered2;
    if (shadowMode === 1 && /^#/.test(url)) {
      return `${url}-${idx2}`;
    }
    return url;
  }
  function ddc(sel, Ctor, data, children = EmptyArray) {
    if (false) {
      assert2.isTrue(isString(sel), `dc() 1st argument sel must be a string.`);
      assert2.isTrue(isObject(data), `dc() 3nd argument data must be an object.`);
      assert2.isTrue(arguments.length === 3 || isArray$1(children), `dc() 4nd argument data must be an array.`);
    }
    if (isNull(Ctor) || isUndefined$1(Ctor)) {
      return null;
    }
    if (!isComponentConstructor(Ctor)) {
      throw new Error(`Invalid LWC Constructor ${toString(Ctor)} for custom element <${sel}>.`);
    }
    return c(sel, Ctor, data, children);
  }
  function dc(Ctor, data, children = EmptyArray) {
    if (false) {
      assert2.isTrue(isObject(data), `dc() 2nd argument data must be an object.`);
      assert2.isTrue(arguments.length === 3 || isArray$1(children), `dc() 3rd argument data must be an array.`);
    }
    if (isNull(Ctor) || isUndefined$1(Ctor)) {
      return null;
    }
    if (!isComponentConstructor(Ctor)) {
      throw new Error(`Invalid constructor: "${toString(Ctor)}" is not a LightningElement constructor.`);
    }
    const sel = getComponentRegisteredName(Ctor);
    if (isUndefined$1(sel) || sel === "") {
      throw new Error(`Invalid LWC constructor ${toString(Ctor)} does not have a registered name`);
    }
    return c(sel, Ctor, data, children);
  }
  function sc(vnodes) {
    if (false) {
      assert2.isTrue(isArray$1(vnodes), "sc() api can only work with arrays.");
    }
    markAsDynamicChildren(vnodes);
    return vnodes;
  }
  function shc(content) {
    const sanitizedString = sanitizeHtmlContent(content);
    return createSanitizedHtmlContent(sanitizedString);
  }
  var ncls = normalizeClass;
  var api = freeze({
    s,
    h,
    c,
    i,
    f,
    t,
    d,
    b,
    k,
    co,
    dc,
    fr,
    ti,
    st,
    gid,
    fid,
    shc,
    ssf,
    ddc,
    sp,
    ncls
  });
  var operationIdNameMapping = [
    "constructor",
    "render",
    "patch",
    "connectedCallback",
    "renderedCallback",
    "disconnectedCallback",
    "errorCallback",
    "lwc-render",
    "lwc-rerender",
    "lwc-ssr-hydrate"
  ];
  var operationTooltipMapping = [
    // constructor
    "component constructor()",
    // render
    "component render() and virtual DOM rendered",
    // patch
    "component DOM rendered",
    // connectedCallback
    "component connectedCallback()",
    // renderedCallback
    "component renderedCallback()",
    // disconnectedCallback
    "component disconnectedCallback()",
    // errorCallback
    "component errorCallback()",
    // lwc-render
    "component first rendered",
    // lwc-rerender
    "component re-rendered",
    // lwc-ssr-hydrate
    "component hydrated from server-rendered HTML"
  ];
  var isUserTimingSupported = typeof performance !== "undefined" && typeof performance.mark === "function" && typeof performance.clearMarks === "function" && typeof performance.measure === "function" && typeof performance.clearMeasures === "function";
  var start = !isUserTimingSupported ? noop : (markName) => {
    performance.mark(markName);
  };
  var end = !isUserTimingSupported ? noop : (measureName, markName, devtools) => {
    performance.measure(measureName, {
      start: markName,
      detail: {
        devtools: {
          dataType: "track-entry",
          track: "\u26A1\uFE0F Lightning Web Components",
          ...devtools
        }
      }
    });
    performance.clearMarks(markName);
    performance.clearMeasures(measureName);
  };
  function getOperationName(opId) {
    return operationIdNameMapping[opId];
  }
  function getMeasureName(opId, vm) {
    return `${getComponentTag(vm)} - ${getOperationName(opId)}`;
  }
  function getMarkName(opId, vm) {
    return `${getMeasureName(opId, vm)} - ${vm.idx}`;
  }
  function getProperties(vm) {
    return [
      ["Tag Name", vm.tagName],
      ["Component ID", String(vm.idx)],
      ["Render Mode", vm.renderMode === 0 ? "light DOM" : "shadow DOM"],
      ["Shadow Mode", vm.shadowMode === 0 ? "native" : "synthetic"]
    ];
  }
  function getColor(opId) {
    switch (opId) {
      // GlobalSsrHydrate, GlobalRender, and Constructor tend to occur at the top level
      case 7:
      case 9:
      case 0:
        return "primary";
      // GlobalRerender also occurs at the top level, but we want to use tertiary (green) because it's easier to
      // distinguish from primary, and at a glance you should be able to easily tell re-renders from first renders.
      case 8:
        return "tertiary";
      // Everything else (patch/render/callbacks)
      default:
        return "secondary";
    }
  }
  function getMutationProperties(mutationLogs) {
    if (isUndefined$1(mutationLogs)) {
      return EmptyArray;
    }
    if (!mutationLogs.length) {
      return EmptyArray;
    }
    const tagNamesToIdsAndProps = /* @__PURE__ */ new Map();
    for (const { vm: { tagName, idx: idx2 }, prop } of mutationLogs) {
      let idsAndProps = tagNamesToIdsAndProps.get(tagName);
      if (isUndefined$1(idsAndProps)) {
        idsAndProps = { ids: /* @__PURE__ */ new Set(), keys: /* @__PURE__ */ new Set() };
        tagNamesToIdsAndProps.set(tagName, idsAndProps);
      }
      idsAndProps.ids.add(idx2);
      idsAndProps.keys.add(prop);
    }
    const entries2 = ArraySort.call([...tagNamesToIdsAndProps], (a, b2) => a[0].localeCompare(b2[0]));
    const tagNames = ArrayMap.call(entries2, (item) => item[0]);
    const tagNamesToDisplayTagNames = /* @__PURE__ */ new Map();
    for (const tagName of tagNames) {
      const { ids } = tagNamesToIdsAndProps.get(tagName);
      const displayTagName = `<${tagName}>${ids.size > 1 ? ` (\xD7${ids.size})` : ""}`;
      tagNamesToDisplayTagNames.set(tagName, displayTagName);
    }
    const usePlural = tagNames.length > 1 || tagNamesToIdsAndProps.get(tagNames[0]).ids.size > 1;
    const result = [
      [
        `Component${usePlural ? "s" : ""}`,
        ArrayJoin.call(ArrayMap.call(tagNames, (_) => tagNamesToDisplayTagNames.get(_)), ", ")
      ]
    ];
    for (const [prettyTagName, { keys: keys2 }] of entries2) {
      const displayTagName = tagNamesToDisplayTagNames.get(prettyTagName);
      ArrayPush$1.call(result, [displayTagName, ArrayJoin.call(ArraySort.call([...keys2]), ", ")]);
    }
    return result;
  }
  function getTooltipText(measureName, opId) {
    return `${measureName} - ${operationTooltipMapping[opId]}`;
  }
  var isMeasureEnabled = false;
  var isProfilerEnabled = false;
  var currentDispatcher = noop;
  function logOperationStart(opId, vm) {
    if (isMeasureEnabled) {
      const markName = getMarkName(opId, vm);
      start(markName);
    }
    if (isProfilerEnabled) {
      currentDispatcher(opId, 0, vm.tagName, vm.idx, vm.renderMode, vm.shadowMode);
    }
  }
  function logOperationEnd(opId, vm) {
    if (isMeasureEnabled) {
      const markName = getMarkName(opId, vm);
      const measureName = getMeasureName(opId, vm);
      end(measureName, markName, {
        color: getColor(opId),
        tooltipText: getTooltipText(measureName, opId),
        properties: getProperties(vm)
      });
    }
    if (isProfilerEnabled) {
      currentDispatcher(opId, 1, vm.tagName, vm.idx, vm.renderMode, vm.shadowMode);
    }
  }
  function logGlobalOperationStart(opId) {
    if (isMeasureEnabled) {
      const markName = getOperationName(opId);
      start(markName);
    }
    if (isProfilerEnabled) {
      currentDispatcher(
        opId,
        0
        /* Phase.Start */
      );
    }
  }
  function logGlobalOperationStartWithVM(opId, vm) {
    if (isMeasureEnabled) {
      const markName = getMarkName(opId, vm);
      start(markName);
    }
    if (isProfilerEnabled) {
      currentDispatcher(opId, 0, vm.tagName, vm.idx, vm.renderMode, vm.shadowMode);
    }
  }
  function logGlobalOperationEnd(opId, mutationLogs) {
    if (isMeasureEnabled) {
      const opName = getOperationName(opId);
      const markName = opName;
      end(opName, markName, {
        color: getColor(opId),
        tooltipText: getTooltipText(opName, opId),
        properties: getMutationProperties(mutationLogs)
      });
    }
    if (isProfilerEnabled) {
      currentDispatcher(
        opId,
        1
        /* Phase.Stop */
      );
    }
  }
  function logGlobalOperationEndWithVM(opId, vm) {
    if (isMeasureEnabled) {
      const opName = getOperationName(opId);
      const markName = getMarkName(opId, vm);
      end(opName, markName, {
        color: getColor(opId),
        tooltipText: getTooltipText(opName, opId),
        properties: getProperties(vm)
      });
    }
    if (isProfilerEnabled) {
      currentDispatcher(opId, 1, vm.tagName, vm.idx, vm.renderMode, vm.shadowMode);
    }
  }
  var MAX_CACHE_KEY = 3;
  var fragmentCache = ArrayFrom({ length: MAX_CACHE_KEY + 1 }, () => /* @__PURE__ */ new WeakMap());
  if (false) {
    window.__lwcResetFragmentCache = () => {
      for (let i2 = 0; i2 < fragmentCache.length; i2++) {
        fragmentCache[i2] = /* @__PURE__ */ new WeakMap();
      }
    };
  }
  function getFromFragmentCache(cacheKey, strings) {
    return fragmentCache[cacheKey].get(strings);
  }
  function setInFragmentCache(cacheKey, strings, element) {
    fragmentCache[cacheKey].set(strings, element);
  }
  var isUpdatingTemplate = false;
  var vmBeingRendered = null;
  function getVMBeingRendered() {
    return vmBeingRendered;
  }
  function setVMBeingRendered(vm) {
    vmBeingRendered = vm;
  }
  function checkHasMatchingRenderMode(template, vm) {
    if (!isReportingEnabled()) {
      return;
    }
    if (template === defaultEmptyTemplate) {
      return;
    }
    const vmIsLight = vm.renderMode === 0;
    const templateIsLight = template.renderMode === "light";
    if (vmIsLight !== templateIsLight) {
      report("RenderModeMismatch", {
        tagName: vm.tagName,
        mode: vm.renderMode
      });
      if (false) {
        const tagName = getComponentTag(vm);
        const message = vmIsLight ? `Light DOM components can't render shadow DOM templates. Add an 'lwc:render-mode="light"' directive to the root template tag of ${tagName}.` : `Shadow DOM components template can't render light DOM templates. Either remove the 'lwc:render-mode' directive from ${tagName} or set it to 'lwc:render-mode="shadow"`;
        logError(message);
      }
    }
  }
  var browserExpressionSerializer = (partToken, classAttrToken) => {
    const type = StringCharAt.call(partToken, 0);
    switch (type) {
      case "c":
        return classAttrToken;
      case "t":
        return " ";
      default:
        return "";
    }
  };
  function buildSerializeExpressionFn(parts) {
    {
      return browserExpressionSerializer;
    }
  }
  function buildParseFragmentFn(createFragmentFn) {
    return function parseFragment2(strings, ...keys2) {
      return function applyFragmentParts(parts) {
        const { context: { hasScopedStyles, stylesheetToken }, shadowMode, renderer: renderer2 } = getVMBeingRendered();
        const hasStyleToken = !isUndefined$1(stylesheetToken);
        const isSyntheticShadow = shadowMode === 1;
        let cacheKey = 0;
        if (hasStyleToken && hasScopedStyles) {
          cacheKey |= 1;
        }
        if (hasStyleToken && isSyntheticShadow) {
          cacheKey |= 2;
        }
        {
          const cached = getFromFragmentCache(cacheKey, strings);
          if (!isUndefined$1(cached)) {
            return cached;
          }
        }
        if (hasStyleToken && !isValidScopeToken(stylesheetToken)) {
          throw new Error("stylesheet token must be a valid string");
        }
        const classToken = hasScopedStyles && hasStyleToken ? " " + stylesheetToken : "";
        const classAttrToken = hasScopedStyles && hasStyleToken ? ` class="${stylesheetToken}"` : "";
        const attrToken = hasStyleToken && isSyntheticShadow ? " " + stylesheetToken : "";
        const exprClassToken = classAttrToken;
        const serializeExpression = buildSerializeExpressionFn();
        let htmlFragment = "";
        for (let i2 = 0, n = keys2.length; i2 < n; i2++) {
          switch (keys2[i2]) {
            case 0:
              htmlFragment += strings[i2] + classToken;
              break;
            case 1:
              htmlFragment += strings[i2] + classAttrToken;
              break;
            case 2:
              htmlFragment += strings[i2] + attrToken;
              break;
            case 3:
              htmlFragment += strings[i2] + classAttrToken + attrToken;
              break;
            default:
              htmlFragment += strings[i2] + serializeExpression(keys2[i2], exprClassToken);
              break;
          }
        }
        htmlFragment += strings[strings.length - 1];
        const element = createFragmentFn(htmlFragment, renderer2);
        {
          setInFragmentCache(cacheKey, strings, element);
        }
        return element;
      };
    };
  }
  var parseFragment = buildParseFragmentFn((html, renderer2) => {
    const { createFragment } = renderer2;
    return createFragment(maybeSanitizeHtmlContent(html));
  });
  var parseSVGFragment = buildParseFragmentFn((html, renderer2) => {
    const { createFragment, getFirstChild } = renderer2;
    const fragment = createFragment(maybeSanitizeHtmlContent("<svg>" + html + "</svg>"));
    return getFirstChild(fragment);
  });
  function evaluateTemplate(vm, html) {
    if (false) {
      html = getTemplateOrSwappedTemplate(html);
    }
    const isUpdatingTemplateInception = isUpdatingTemplate;
    const vmOfTemplateBeingUpdatedInception = vmBeingRendered;
    let vnodes = [];
    runWithBoundaryProtection(vm, vm.owner, () => {
      vmBeingRendered = vm;
      logOperationStart(1, vm);
    }, () => {
      const { component, context, cmpSlots, cmpTemplate, tro } = vm;
      tro.observe(() => {
        if (html !== cmpTemplate) {
          if (!isTemplateRegistered(html)) {
            throw new TypeError(`Invalid template returned by the render() method on ${vm.tagName}. It must return an imported template (e.g.: \`import html from "./${vm.def.name}.html"\`), instead, it has returned: ${toString(html)}.`);
          }
          checkHasMatchingRenderMode(html, vm);
          if (!isNull(cmpTemplate)) {
            resetComponentRoot(vm);
          }
          vm.cmpTemplate = html;
          context.tplCache = create(null);
          context.hasScopedStyles = computeHasScopedStyles(html, vm);
          updateStylesheetToken(vm, html);
          const stylesheetsContent = getStylesheetsContent(vm, html);
          context.styleVNodes = stylesheetsContent.length === 0 ? null : createStylesheet(vm, stylesheetsContent);
        }
        if (false) {
          validateSlots(vm);
          setActiveVM(vm);
        }
        vm.velements = [];
        isUpdatingTemplate = true;
        vnodes = Reflect.apply(html, void 0, [
          api,
          component,
          cmpSlots,
          context.tplCache
        ]);
        const { styleVNodes } = context;
        if (!isNull(styleVNodes)) {
          vnodes = [...styleVNodes, ...vnodes];
        }
      });
    }, () => {
      isUpdatingTemplate = isUpdatingTemplateInception;
      vmBeingRendered = vmOfTemplateBeingUpdatedInception;
      logOperationEnd(1, vm);
    });
    if (false) {
      if (!isArray$1(vnodes)) {
        logError(`Compiler should produce html functions that always return an array.`);
      }
    }
    return vnodes;
  }
  function computeHasScopedStylesInStylesheets(stylesheets) {
    if (hasStyles(stylesheets)) {
      for (let i2 = 0; i2 < stylesheets.length; i2++) {
        if (isTrue(stylesheets[i2][KEY__SCOPED_CSS])) {
          return true;
        }
      }
    }
    return false;
  }
  function computeHasScopedStyles(template, vm) {
    const { stylesheets } = template;
    const vmStylesheets = !isUndefined$1(vm) ? vm.stylesheets : null;
    return computeHasScopedStylesInStylesheets(stylesheets) || computeHasScopedStylesInStylesheets(vmStylesheets);
  }
  function hasStyles(stylesheets) {
    return !isUndefined$1(stylesheets) && !isNull(stylesheets) && stylesheets.length > 0;
  }
  var isInvokingRender = false;
  var vmBeingConstructed = null;
  function isBeingConstructed(vm) {
    return vmBeingConstructed === vm;
  }
  function invokeComponentCallback(vm, fn, args) {
    const { component, callHook: callHook2, owner } = vm;
    runWithBoundaryProtection(vm, owner, noop, () => {
      callHook2(component, fn, args);
    }, noop);
  }
  function invokeComponentConstructor(vm, Ctor) {
    const vmBeingConstructedInception = vmBeingConstructed;
    let error;
    logOperationStart(0, vm);
    vmBeingConstructed = vm;
    try {
      const result = new Ctor();
      const useStrictValidation = !lwcRuntimeFlags.DISABLE_STRICT_VALIDATION && true;
      const isMismatchedConstructor = vmBeingConstructed.component !== result;
      const isInvalidConstructor = isMismatchedConstructor || useStrictValidation && result instanceof HTMLElement;
      if (isInvalidConstructor) {
        throw new TypeError("Invalid component constructor, the class should extend LightningElement.");
      }
    } catch (e) {
      error = Object(e);
    } finally {
      logOperationEnd(0, vm);
      vmBeingConstructed = vmBeingConstructedInception;
      if (!isUndefined$1(error)) {
        addErrorComponentStack(vm, error);
        throw error;
      }
    }
  }
  function invokeComponentRenderMethod(vm) {
    const { def: { render }, callHook: callHook2, component, owner } = vm;
    const isRenderBeingInvokedInception = isInvokingRender;
    const vmBeingRenderedInception = getVMBeingRendered();
    let html;
    let renderInvocationSuccessful = false;
    runWithBoundaryProtection(vm, owner, () => {
      isInvokingRender = true;
      setVMBeingRendered(vm);
    }, () => {
      vm.tro.observe(() => {
        html = callHook2(component, render);
        renderInvocationSuccessful = true;
      });
    }, () => {
      isInvokingRender = isRenderBeingInvokedInception;
      setVMBeingRendered(vmBeingRenderedInception);
    });
    return renderInvocationSuccessful ? evaluateTemplate(vm, html) : [];
  }
  function invokeEventListener(vm, fn, thisValue, event) {
    const { callHook: callHook2, owner } = vm;
    runWithBoundaryProtection(vm, owner, noop, () => {
      if (false) {
        assert2.isTrue(isFunction$1(fn), `Invalid event handler for event '${event.type}' on ${vm}.`);
      }
      callHook2(thisValue, fn, [event]);
    }, noop);
  }
  var registeredComponentMap = /* @__PURE__ */ new Map();
  function registerComponent(Ctor, metadata) {
    if (isFunction$1(Ctor)) {
      if (false) {
        checkVersionMismatch(Ctor, "component");
      }
      registeredComponentMap.set(Ctor, metadata);
    }
    return Ctor;
  }
  function getComponentRegisteredTemplate(Ctor) {
    return registeredComponentMap.get(Ctor)?.tmpl;
  }
  function getComponentRegisteredName(Ctor) {
    return registeredComponentMap.get(Ctor)?.sel;
  }
  function getComponentAPIVersion(Ctor) {
    const metadata = registeredComponentMap.get(Ctor);
    const apiVersion = metadata?.apiVersion;
    if (isUndefined$1(apiVersion)) {
      return LOWEST_API_VERSION;
    }
    return apiVersion;
  }
  function supportsSyntheticElementInternals(Ctor) {
    return registeredComponentMap.get(Ctor)?.enableSyntheticElementInternals || false;
  }
  function isComponentFeatureEnabled(Ctor) {
    const flag = registeredComponentMap.get(Ctor)?.componentFeatureFlag;
    return flag?.value !== false;
  }
  function getComponentMetadata(Ctor) {
    return registeredComponentMap.get(Ctor);
  }
  function getTemplateReactiveObserver(vm) {
    const reactiveObserver = createReactiveObserver(() => {
      const { isDirty } = vm;
      if (isFalse(isDirty)) {
        markComponentAsDirty(vm);
        scheduleRehydration(vm);
      }
    });
    if (false) {
      associateReactiveObserverWithVM(reactiveObserver, vm);
    }
    return reactiveObserver;
  }
  function resetTemplateObserverAndUnsubscribe(vm) {
    const { tro, component } = vm;
    tro.reset();
    if (lwcRuntimeFlags.ENABLE_EXPERIMENTAL_SIGNALS) {
      unsubscribeFromSignals(component);
    }
  }
  function renderComponent(vm) {
    if (false) {
      assert2.invariant(vm.isDirty, `${vm} is not dirty.`);
    }
    resetTemplateObserverAndUnsubscribe(vm);
    const vnodes = invokeComponentRenderMethod(vm);
    vm.isDirty = false;
    vm.isScheduled = false;
    return vnodes;
  }
  function markComponentAsDirty(vm) {
    if (false) {
      const vmBeingRendered2 = getVMBeingRendered();
      assert2.isFalse(vm.isDirty, `markComponentAsDirty() for ${vm} should not be called when the component is already dirty.`);
      assert2.isFalse(isInvokingRender, `markComponentAsDirty() for ${vm} cannot be called during rendering of ${vmBeingRendered2}.`);
      assert2.isFalse(isUpdatingTemplate, `markComponentAsDirty() for ${vm} cannot be called while updating template of ${vmBeingRendered2}.`);
    }
    vm.isDirty = true;
  }
  var cmpEventListenerMap = /* @__PURE__ */ new WeakMap();
  function getWrappedComponentsListener(vm, listener) {
    if (!isFunction$1(listener)) {
      throw new TypeError("Expected an EventListener but received " + typeof listener);
    }
    let wrappedListener = cmpEventListenerMap.get(listener);
    if (isUndefined$1(wrappedListener)) {
      wrappedListener = function(event) {
        invokeEventListener(vm, listener, void 0, event);
      };
      cmpEventListenerMap.set(listener, wrappedListener);
    }
    return wrappedListener;
  }
  function __classPrivateFieldGet(receiver, state, kind, f2) {
    if (typeof state === "function" ? receiver !== state || !f2 : !state.has(receiver)) throw new TypeError("Cannot read private member from an object whose class did not declare it");
    return kind === "m" ? f2 : kind === "a" ? f2.call(receiver) : f2 ? f2.value : state.get(receiver);
  }
  function __classPrivateFieldSet(receiver, state, value, kind, f2) {
    if (typeof state === "function" ? receiver !== state || true : !state.has(receiver)) throw new TypeError("Cannot write private member to an object whose class did not declare it");
    return state.set(receiver, value), value;
  }
  var _ContextBinding_renderer;
  var _ContextBinding_providedContextVarieties;
  var _ContextBinding_elm;
  var contextProviderUnregisters = /* @__PURE__ */ new WeakMap();
  var ContextBinding = class {
    constructor(vm, component, providedContextVarieties) {
      _ContextBinding_renderer.set(this, void 0);
      _ContextBinding_providedContextVarieties.set(this, void 0);
      _ContextBinding_elm.set(this, void 0);
      this.component = component;
      __classPrivateFieldSet(this, _ContextBinding_renderer, vm.renderer);
      __classPrivateFieldSet(this, _ContextBinding_elm, vm.elm);
      __classPrivateFieldSet(this, _ContextBinding_providedContextVarieties, providedContextVarieties);
      const unregister = __classPrivateFieldGet(this, _ContextBinding_renderer, "f").registerContextProvider(__classPrivateFieldGet(this, _ContextBinding_elm, "f"), ContextEventName, (contextConsumer) => {
        return contextConsumer.setNewContext(__classPrivateFieldGet(this, _ContextBinding_providedContextVarieties, "f"));
      });
      if (unregister) {
        const unregisters = contextProviderUnregisters.get(vm);
        if (isUndefined$1(unregisters)) {
          contextProviderUnregisters.set(vm, [unregister]);
        } else {
          ArrayPush$1.call(unregisters, unregister);
        }
      }
    }
    provideContext(contextVariety, providedContextSignal) {
      if (__classPrivateFieldGet(this, _ContextBinding_providedContextVarieties, "f").has(contextVariety)) {
        logWarnOnce("Multiple contexts of the same variety were provided. Only the first context will be used.");
        return;
      }
      __classPrivateFieldGet(this, _ContextBinding_providedContextVarieties, "f").set(contextVariety, providedContextSignal);
    }
    consumeContext(contextVariety, contextProvidedCallback) {
      __classPrivateFieldGet(this, _ContextBinding_renderer, "f").registerContextConsumer(__classPrivateFieldGet(this, _ContextBinding_elm, "f"), ContextEventName, {
        setNewContext: (providerContextVarieties) => {
          if (providerContextVarieties.has(contextVariety)) {
            contextProvidedCallback(providerContextVarieties.get(contextVariety));
            return true;
          }
          return false;
        }
      });
    }
  };
  _ContextBinding_renderer = /* @__PURE__ */ new WeakMap(), _ContextBinding_providedContextVarieties = /* @__PURE__ */ new WeakMap(), _ContextBinding_elm = /* @__PURE__ */ new WeakMap();
  function connectContext(vm) {
    connect(vm, keys(vm.cmpFields), vm.cmpFields);
    connect(vm, keys(vm.cmpProps), vm.cmpProps);
  }
  function disconnectContext(vm) {
    disconnect(vm, keys(vm.cmpFields), vm.cmpFields);
    disconnect(vm, keys(vm.cmpProps), vm.cmpProps);
    const unregisters = contextProviderUnregisters.get(vm);
    if (!isUndefined$1(unregisters)) {
      for (let i2 = 0; i2 < unregisters.length; i2++) {
        unregisters[i2]();
      }
      contextProviderUnregisters.delete(vm);
    }
  }
  function connect(vm, enumerableKeys, contextContainer) {
    const contextKeys2 = getContextKeys();
    if (isUndefined$1(contextKeys2)) {
      return;
    }
    const { connectContext: connectContext2 } = contextKeys2;
    const { component } = vm;
    const contextfulKeys = ArrayFilter.call(enumerableKeys, (enumerableKey) => isTrustedContext(contextContainer[enumerableKey]));
    if (contextfulKeys.length === 0) {
      return;
    }
    const providedContextVarieties = /* @__PURE__ */ new Map();
    try {
      for (let i2 = 0; i2 < contextfulKeys.length; i2++) {
        contextContainer[contextfulKeys[i2]][connectContext2](new ContextBinding(vm, component, providedContextVarieties));
      }
    } catch (err) {
      logWarnOnce(`Attempted to connect to trusted context but received the following error: ${err.message}`);
    }
  }
  function disconnect(vm, enumerableKeys, contextContainer) {
    const contextKeys2 = getContextKeys();
    if (!contextKeys2) {
      return;
    }
    const { disconnectContext: disconnectContext2 } = contextKeys2;
    const { component } = vm;
    const contextfulKeys = ArrayFilter.call(enumerableKeys, (enumerableKey) => isTrustedContext(contextContainer[enumerableKey]));
    if (contextfulKeys.length === 0) {
      return;
    }
    try {
      for (let i2 = 0; i2 < contextfulKeys.length; i2++) {
        contextContainer[contextfulKeys[i2]][disconnectContext2](component);
      }
    } catch (err) {
      logWarnOnce(`Attempted to disconnect from trusted context but received the following error: ${err.message}`);
    }
  }
  var idx = 0;
  var ViewModelReflection = /* @__PURE__ */ new WeakMap();
  function callHook(cmp, fn, args = []) {
    return fn.apply(cmp, args);
  }
  function setHook(cmp, prop, newValue) {
    cmp[prop] = newValue;
  }
  function getHook(cmp, prop) {
    return cmp[prop];
  }
  function rerenderVM(vm) {
    rehydrate(vm);
  }
  function connectRootElement(elm) {
    const vm = getAssociatedVM(elm);
    if (false) {
      flushMutationLogsForVM(vm);
    }
    logGlobalOperationStartWithVM(7, vm);
    if (vm.state === 1) {
      disconnectRootElement(elm);
    }
    runConnectedCallback(vm);
    rehydrate(vm);
    logGlobalOperationEndWithVM(7, vm);
  }
  function disconnectRootElement(elm) {
    const vm = getAssociatedVM(elm);
    resetComponentStateWhenRemoved(vm);
  }
  function appendVM(vm) {
    rehydrate(vm);
  }
  function resetComponentStateWhenRemoved(vm) {
    const { state } = vm;
    if (state !== 2) {
      resetTemplateObserverAndUnsubscribe(vm);
      runDisconnectedCallback(vm);
      runChildNodesDisconnectedCallback(vm);
      runLightChildNodesDisconnectedCallback(vm);
    }
  }
  function removeVM(vm) {
    if (false) {
      if (lwcRuntimeFlags.DISABLE_NATIVE_CUSTOM_ELEMENT_LIFECYCLE) {
        assert2.isTrue(vm.state === 1 || vm.state === 2, `${vm} must have been connected.`);
      }
    }
    resetComponentStateWhenRemoved(vm);
  }
  function getNearestShadowAncestor(owner) {
    let ancestor = owner;
    while (!isNull(ancestor) && ancestor.renderMode === 0) {
      ancestor = ancestor.owner;
    }
    return ancestor;
  }
  function createVM(elm, ctor, renderer2, options) {
    const { mode, owner, tagName, hydrated } = options;
    const def = getComponentInternalDef(ctor);
    const apiVersion = getComponentAPIVersion(ctor);
    const vm = {
      elm,
      def,
      idx: idx++,
      state: 0,
      isScheduled: false,
      isDirty: true,
      tagName,
      mode,
      owner,
      refVNodes: null,
      attachedEventListeners: /* @__PURE__ */ new WeakMap(),
      children: EmptyArray,
      aChildren: EmptyArray,
      velements: EmptyArray,
      cmpProps: create(null),
      cmpFields: create(null),
      cmpSlots: { slotAssignments: create(null) },
      cmpTemplate: null,
      hydrated: Boolean(hydrated),
      renderMode: def.renderMode,
      context: {
        stylesheetToken: void 0,
        hasTokenInClass: void 0,
        hasTokenInAttribute: void 0,
        hasScopedStyles: void 0,
        styleVNodes: null,
        tplCache: EmptyObject,
        wiredConnecting: EmptyArray,
        wiredDisconnecting: EmptyArray
      },
      // Properties set right after VM creation.
      tro: null,
      shadowMode: null,
      stylesheets: null,
      // Properties set by the LightningElement constructor.
      component: null,
      shadowRoot: null,
      renderRoot: null,
      callHook,
      setHook,
      getHook,
      renderer: renderer2,
      apiVersion
    };
    if (false) {
      vm.debugInfo = create(null);
    }
    vm.stylesheets = computeStylesheets(vm, def.ctor);
    vm.shadowMode = computeShadowMode(def, vm.owner, renderer2, hydrated);
    vm.tro = getTemplateReactiveObserver(vm);
    if (isReportingEnabled() && vm.renderMode === 1) {
      report("ShadowModeUsage", {
        tagName: vm.tagName,
        mode: vm.shadowMode
      });
    }
    if (false) {
      vm.toString = () => {
        return `[object:vm ${def.name} (${vm.idx})]`;
      };
    }
    invokeComponentConstructor(vm, def.ctor);
    if (hasWireAdapters(vm)) {
      installWireAdapters(vm);
    }
    return vm;
  }
  function validateComponentStylesheets(vm, stylesheets) {
    let valid = true;
    const validate = (arrayOrStylesheet) => {
      if (isArray$1(arrayOrStylesheet)) {
        for (let i2 = 0; i2 < arrayOrStylesheet.length; i2++) {
          validate(arrayOrStylesheet[i2]);
        }
      } else if (!isFunction$1(arrayOrStylesheet)) {
        valid = false;
      }
    };
    if (!isArray$1(stylesheets)) {
      valid = false;
    } else {
      validate(stylesheets);
    }
    return valid;
  }
  function computeStylesheets(vm, ctor) {
    warnOnStylesheetsMutation(ctor);
    const { stylesheets } = ctor;
    if (!isUndefined$1(stylesheets)) {
      const valid = validateComponentStylesheets(vm, stylesheets);
      if (valid) {
        return flattenStylesheets(stylesheets);
      } else if (false) {
        logError(`static stylesheets must be an array of CSS stylesheets. Found invalid stylesheets on <${vm.tagName}>`, vm);
      }
    }
    return null;
  }
  function warnOnStylesheetsMutation(ctor) {
    if (false) {
      let { stylesheets } = ctor;
      defineProperty(ctor, "stylesheets", {
        enumerable: true,
        configurable: true,
        get() {
          return stylesheets;
        },
        set(newValue) {
          logWarnOnce(`Dynamically setting the "stylesheets" static property on ${ctor.name} will not affect the stylesheets injected.`);
          stylesheets = newValue;
        }
      });
    }
  }
  function computeShadowAndRenderMode(Ctor, renderer2) {
    const def = getComponentInternalDef(Ctor);
    const { renderMode } = def;
    const shadowMode = computeShadowMode(
      def,
      /* owner */
      null,
      renderer2,
      false
    );
    return { renderMode, shadowMode };
  }
  function computeShadowMode(def, owner, renderer2, hydrated) {
    if (
      // Force the shadow mode to always be native. Used for running tests with synthetic shadow patches
      // on, but components running in actual native shadow mode
      // If synthetic shadow is explicitly disabled, use pure-native
      lwcRuntimeFlags.DISABLE_SYNTHETIC_SHADOW || // hydration only supports native shadow
      isTrue(hydrated)
    ) {
      return 0;
    }
    const { isSyntheticShadowDefined } = renderer2;
    let shadowMode;
    if (isSyntheticShadowDefined) {
      if (def.renderMode === 0) {
        shadowMode = 0;
      } else if (def.shadowSupportMode === "native") {
        shadowMode = 0;
      } else {
        const shadowAncestor = getNearestShadowAncestor(owner);
        if (!isNull(shadowAncestor) && shadowAncestor.shadowMode === 0) {
          shadowMode = 0;
        } else {
          shadowMode = 1;
        }
      }
    } else {
      shadowMode = 0;
    }
    return shadowMode;
  }
  function associateVM(obj, vm) {
    ViewModelReflection.set(obj, vm);
  }
  function getAssociatedVM(obj) {
    const vm = ViewModelReflection.get(obj);
    if (false) {
      assertIsVM(vm);
    }
    return vm;
  }
  function getAssociatedVMIfPresent(obj) {
    const maybeVm = ViewModelReflection.get(obj);
    if (false) {
      if (!isUndefined$1(maybeVm)) {
        assertIsVM(maybeVm);
      }
    }
    return maybeVm;
  }
  function rehydrate(vm) {
    if (isTrue(vm.isDirty)) {
      const children = renderComponent(vm);
      patchShadowRoot(vm, children);
    }
  }
  function patchShadowRoot(vm, newCh) {
    const { renderRoot, children: oldCh, renderer: renderer2 } = vm;
    resetRefVNodes(vm);
    vm.children = newCh;
    if (newCh.length > 0 || oldCh.length > 0) {
      if (oldCh !== newCh) {
        runWithBoundaryProtection(vm, vm, () => {
          logOperationStart(2, vm);
        }, () => {
          patchChildren(oldCh, newCh, renderRoot, renderer2);
        }, () => {
          logOperationEnd(2, vm);
        });
      }
    }
    if (vm.state === 1) {
      runRenderedCallback(vm);
    }
  }
  function runRenderedCallback(vm) {
    const { def: { renderedCallback } } = vm;
    if (!isUndefined$1(renderedCallback)) {
      logOperationStart(4, vm);
      invokeComponentCallback(vm, renderedCallback);
      logOperationEnd(4, vm);
    }
  }
  var rehydrateQueue = [];
  function flushRehydrationQueue() {
    const mutationLogs = true ? void 0 : getAndFlushMutationLogs();
    logGlobalOperationStart(
      8
      /* OperationId.GlobalRerender */
    );
    if (false) {
      assert2.invariant(rehydrateQueue.length, `If rehydrateQueue was scheduled, it is because there must be at least one VM on this pending queue instead of ${rehydrateQueue}.`);
    }
    const vms = rehydrateQueue.sort((a, b2) => a.idx - b2.idx);
    rehydrateQueue = [];
    for (let i2 = 0, len = vms.length; i2 < len; i2 += 1) {
      const vm = vms[i2];
      try {
        if (vm.state === 1) {
          rehydrate(vm);
        }
      } catch (error) {
        if (i2 + 1 < len) {
          if (rehydrateQueue.length === 0) {
            addCallbackToNextTick(flushRehydrationQueue);
          }
          ArrayUnshift.apply(rehydrateQueue, ArraySlice.call(vms, i2 + 1));
        }
        logGlobalOperationEnd(8, mutationLogs);
        throw error;
      }
    }
    logGlobalOperationEnd(8, mutationLogs);
  }
  function runConnectedCallback(vm) {
    const { state } = vm;
    if (state === 1) {
      return;
    }
    vm.state = 1;
    if (hasWireAdapters(vm)) {
      connectWireAdapters(vm);
    }
    if (lwcRuntimeFlags.ENABLE_EXPERIMENTAL_SIGNALS) {
      connectContext(vm);
    }
    const { connectedCallback } = vm.def;
    if (!isUndefined$1(connectedCallback)) {
      logOperationStart(3, vm);
      invokeComponentCallback(vm, connectedCallback);
      logOperationEnd(3, vm);
    }
    if (lwcRuntimeFlags.DISABLE_NATIVE_CUSTOM_ELEMENT_LIFECYCLE && isReportingEnabled()) {
      if (!vm.renderer.isConnected(vm.elm)) {
        if (false) {
          logWarnOnce(`Element <${vm.tagName}> fired a \`connectedCallback\` and rendered, but was not connected to the DOM. Please ensure all components are actually connected to the DOM, e.g. using \`document.body.appendChild(element)\`. This will not be supported in future versions of LWC and could cause component errors. For details, see: https://sfdc.co/synthetic-lifecycle`);
        }
        report("ConnectedCallbackWhileDisconnected", {
          tagName: vm.tagName
        });
      }
    }
  }
  function hasWireAdapters(vm) {
    return getOwnPropertyNames$1(vm.def.wire).length > 0;
  }
  function runDisconnectedCallback(vm) {
    if (false) {
      assert2.isTrue(vm.state !== 2, `${vm} must be inserted.`);
    }
    if (lwcRuntimeFlags.ENABLE_EXPERIMENTAL_SIGNALS) {
      disconnectContext(vm);
    }
    if (isFalse(vm.isDirty)) {
      vm.isDirty = true;
    }
    vm.state = 2;
    if (hasWireAdapters(vm)) {
      disconnectWireAdapters(vm);
    }
    const { disconnectedCallback } = vm.def;
    if (!isUndefined$1(disconnectedCallback)) {
      logOperationStart(5, vm);
      invokeComponentCallback(vm, disconnectedCallback);
      logOperationEnd(5, vm);
    }
  }
  function runChildNodesDisconnectedCallback(vm) {
    const { velements: vCustomElementCollection } = vm;
    for (let i2 = vCustomElementCollection.length - 1; i2 >= 0; i2 -= 1) {
      const { elm } = vCustomElementCollection[i2];
      if (!isUndefined$1(elm)) {
        const childVM = getAssociatedVMIfPresent(elm);
        if (!isUndefined$1(childVM)) {
          resetComponentStateWhenRemoved(childVM);
        }
      }
    }
  }
  function runLightChildNodesDisconnectedCallback(vm) {
    const { aChildren: adoptedChildren } = vm;
    recursivelyDisconnectChildren(adoptedChildren);
  }
  function recursivelyDisconnectChildren(vnodes) {
    for (let i2 = 0, len = vnodes.length; i2 < len; i2 += 1) {
      const vnode = vnodes[i2];
      if (!isNull(vnode) && !isUndefined$1(vnode.elm)) {
        switch (vnode.type) {
          case 2:
            recursivelyDisconnectChildren(vnode.children);
            break;
          case 3: {
            const vm = getAssociatedVM(vnode.elm);
            resetComponentStateWhenRemoved(vm);
            break;
          }
        }
      }
    }
  }
  function resetComponentRoot(vm) {
    recursivelyRemoveChildren(vm.children, vm);
    vm.children = EmptyArray;
    runChildNodesDisconnectedCallback(vm);
    vm.velements = EmptyArray;
  }
  function recursivelyRemoveChildren(vnodes, vm) {
    const { renderRoot, renderer: { remove } } = vm;
    for (let i2 = 0, len = vnodes.length; i2 < len; i2 += 1) {
      const vnode = vnodes[i2];
      if (!isNull(vnode)) {
        if (isVFragment(vnode)) {
          recursivelyRemoveChildren(vnode.children, vm);
        } else if (!isUndefined$1(vnode.elm)) {
          remove(vnode.elm, renderRoot);
        }
      }
    }
  }
  function scheduleRehydration(vm) {
    if (isTrue(vm.isScheduled)) {
      return;
    }
    vm.isScheduled = true;
    if (rehydrateQueue.length === 0) {
      addCallbackToNextTick(flushRehydrationQueue);
    }
    ArrayPush$1.call(rehydrateQueue, vm);
  }
  function getErrorBoundaryVM(vm) {
    let currentVm = vm;
    while (!isNull(currentVm)) {
      if (!isUndefined$1(currentVm.def.errorCallback)) {
        return currentVm;
      }
      currentVm = currentVm.owner;
    }
  }
  function runWithBoundaryProtection(vm, owner, pre, job, post) {
    let error;
    pre();
    try {
      job();
    } catch (e) {
      error = Object(e);
    } finally {
      post();
      if (!isUndefined$1(error)) {
        addErrorComponentStack(vm, error);
        const errorBoundaryVm = isNull(owner) ? void 0 : getErrorBoundaryVM(owner);
        if (isUndefined$1(errorBoundaryVm)) {
          throw error;
        }
        resetComponentRoot(vm);
        logOperationStart(6, vm);
        const errorCallback = errorBoundaryVm.def.errorCallback;
        invokeComponentCallback(errorBoundaryVm, errorCallback, [error, error.wcStack]);
        logOperationEnd(6, vm);
      }
    }
  }
  function runFormAssociatedCustomElementCallback(vm, faceCb, args) {
    const { renderMode, shadowMode, def: { ctor } } = vm;
    if (shadowMode === 1 && renderMode !== 0 && !supportsSyntheticElementInternals(ctor)) {
      throw new Error("Form associated lifecycle methods are not available in synthetic shadow. Please use native shadow or light DOM.");
    }
    invokeComponentCallback(vm, faceCb, args);
  }
  function runFormAssociatedCallback(elm, form) {
    const vm = getAssociatedVM(elm);
    const { formAssociatedCallback } = vm.def;
    if (!isUndefined$1(formAssociatedCallback)) {
      runFormAssociatedCustomElementCallback(vm, formAssociatedCallback, [form]);
    }
  }
  function runFormDisabledCallback(elm, disabled) {
    const vm = getAssociatedVM(elm);
    const { formDisabledCallback } = vm.def;
    if (!isUndefined$1(formDisabledCallback)) {
      runFormAssociatedCustomElementCallback(vm, formDisabledCallback, [disabled]);
    }
  }
  function runFormResetCallback(elm) {
    const vm = getAssociatedVM(elm);
    const { formResetCallback } = vm.def;
    if (!isUndefined$1(formResetCallback)) {
      runFormAssociatedCustomElementCallback(vm, formResetCallback);
    }
  }
  function runFormStateRestoreCallback(elm, state, reason) {
    const vm = getAssociatedVM(elm);
    const { formStateRestoreCallback } = vm.def;
    if (!isUndefined$1(formStateRestoreCallback)) {
      runFormAssociatedCustomElementCallback(vm, formStateRestoreCallback, [state, reason]);
    }
  }
  function resetRefVNodes(vm) {
    const { cmpTemplate } = vm;
    vm.refVNodes = !isNull(cmpTemplate) && cmpTemplate.hasRefs ? create(null) : null;
  }
  var getElementById = globalThis[KEY__NATIVE_GET_ELEMENT_BY_ID];
  var querySelectorAll = globalThis[KEY__NATIVE_QUERY_SELECTOR_ALL];
  delete globalThis[KEY__NATIVE_GET_ELEMENT_BY_ID];
  delete globalThis[KEY__NATIVE_QUERY_SELECTOR_ALL];
  function isSyntheticShadowRootInstance(rootNode) {
    return rootNode !== document && isTrue(rootNode.synthetic);
  }
  function reportViolation$1(source, target, attrName) {
    let vm = getAssociatedVMIfPresent(source.getRootNode().host);
    if (isUndefined$1(vm)) {
      vm = getAssociatedVMIfPresent(target.getRootNode().host);
    }
    if (isUndefined$1(vm)) {
      return;
    }
    report("CrossRootAriaInSyntheticShadow", {
      tagName: vm.tagName,
      attributeName: attrName
    });
    if (false) {
      logWarnOnce(`Element <${source.tagName.toLowerCase()}> uses attribute "${attrName}" to reference element <${target.tagName.toLowerCase()}>, which is not in the same shadow root. This will break in native shadow DOM. For details, see: https://sfdc.co/synthetic-aria`, vm);
    }
  }
  function parseIdRefAttributeValue(attrValue) {
    return isString(attrValue) ? ArrayFilter.call(StringSplit.call(attrValue, /\s+/), Boolean) : [];
  }
  function detectSyntheticCrossRootAria(elm, attrName, attrValue) {
    const root = elm.getRootNode();
    if (!isSyntheticShadowRootInstance(root)) {
      return;
    }
    if (attrName === "id") {
      if (!isString(attrValue) || attrValue.length === 0) {
        return;
      }
      for (const idRefAttrName of ID_REFERENCING_ATTRIBUTES_SET) {
        const query = `[${idRefAttrName}~="${CSS.escape(attrValue)}"]`;
        const sourceElements = querySelectorAll.call(document, query);
        for (let i2 = 0; i2 < sourceElements.length; i2++) {
          const sourceElement = sourceElements[i2];
          const sourceRoot = sourceElement.getRootNode();
          if (sourceRoot !== root) {
            reportViolation$1(sourceElement, elm, idRefAttrName);
            break;
          }
        }
      }
    } else {
      const ids = parseIdRefAttributeValue(attrValue);
      for (const id of ids) {
        const target = getElementById.call(document, id);
        if (!isNull(target)) {
          const targetRoot = target.getRootNode();
          if (targetRoot !== root) {
            reportViolation$1(elm, target, attrName);
          }
        }
      }
    }
  }
  var enabled = false;
  function enableDetection$1() {
    if (enabled) {
      return;
    }
    enabled = true;
    const { setAttribute } = Element.prototype;
    assign(Element.prototype, {
      setAttribute(attrName, attrValue) {
        setAttribute.call(this, attrName, attrValue);
        if (attrName === "id" || ID_REFERENCING_ATTRIBUTES_SET.has(attrName)) {
          detectSyntheticCrossRootAria(this, attrName, attrValue);
        }
      }
    });
    const idDescriptor = getOwnPropertyDescriptor$1(Element.prototype, "id");
    if (!isUndefined$1(idDescriptor)) {
      const { get, set } = idDescriptor;
      if (isFunction$1(get) && isFunction$1(set)) {
        defineProperty(Element.prototype, "id", {
          get() {
            return get.call(this);
          },
          set(value) {
            set.call(this, value);
            detectSyntheticCrossRootAria(this, "id", value);
          },
          // On the default descriptor for 'id', enumerable and configurable are true
          enumerable: true,
          configurable: true
        });
      }
    }
  }
  function supportsCssEscape() {
    return typeof CSS !== "undefined" && isFunction$1(CSS.escape);
  }
  function isSyntheticShadowLoaded() {
    return hasOwnProperty$1.call(Element.prototype, KEY__SHADOW_TOKEN);
  }
  if (supportsCssEscape() && isSyntheticShadowLoaded()) {
    if (false) {
      enableDetection$1();
    } else {
      onReportingEnabled(enableDetection$1);
    }
  }
  var NON_STANDARD_ARIA_PROPS = [
    "ariaActiveDescendant",
    "ariaControls",
    "ariaDescribedBy",
    "ariaDetails",
    "ariaErrorMessage",
    "ariaFlowTo",
    "ariaLabelledBy",
    "ariaOwns"
  ];
  function isGlobalAriaPolyfillLoaded() {
    return !isUndefined$1(getOwnPropertyDescriptor$1(Element.prototype, "ariaActiveDescendant"));
  }
  function findVM(elm) {
    const { host } = elm.getRootNode();
    const vm = isUndefined$1(host) ? void 0 : getAssociatedVMIfPresent(host);
    if (!isUndefined$1(vm)) {
      return vm;
    }
    let parentElement = elm;
    while (!isNull(parentElement = parentElement.parentElement)) {
      if (parentElement instanceof BaseBridgeElement) {
        const vm2 = getAssociatedVMIfPresent(parentElement);
        if (!isUndefined$1(vm2)) {
          return vm2;
        }
      }
    }
  }
  function checkAndReportViolation(elm, prop, isSetter, setValue) {
    const vm = findVM(elm);
    if (false) {
      logWarnOnce(`Element <${elm.tagName.toLowerCase()}> ` + (isUndefined$1(vm) ? "" : `owned by <${vm.elm.tagName.toLowerCase()}> `) + `uses non-standard property "${prop}". This will be removed in a future version of LWC. See https://sfdc.co/deprecated-aria`);
    }
    let setValueType;
    if (isSetter) {
      setValueType = isNull(setValue) ? "null" : typeof setValue;
    }
    report("NonStandardAriaReflection", {
      tagName: vm?.tagName,
      propertyName: prop,
      isSetter,
      setValueType
    });
  }
  function enableDetection() {
    const { prototype } = Element;
    for (const prop of NON_STANDARD_ARIA_PROPS) {
      const descriptor = getOwnPropertyDescriptor$1(prototype, prop);
      if (false) {
        if (isUndefined$1(descriptor) || isUndefined$1(descriptor.get) || isUndefined$1(descriptor.set)) {
          throw new Error("detect-non-standard-aria.ts loaded before @lwc/aria-reflection");
        }
      }
      const { get, set } = descriptor;
      defineProperty(prototype, prop, {
        get() {
          checkAndReportViolation(this, prop, false, void 0);
          return get.call(this);
        },
        set(val) {
          checkAndReportViolation(this, prop, true, val);
          return set.call(this, val);
        },
        configurable: true,
        enumerable: true
      });
    }
  }
  if (isGlobalAriaPolyfillLoaded()) {
    if (false) {
      enableDetection();
    } else {
      onReportingEnabled(enableDetection);
    }
  }
  var TEMPLATE_PROPS = ["slots", "stylesheetToken", "stylesheets", "renderMode"];
  var STYLESHEET_PROPS = [KEY__SCOPED_CSS, KEY__NATIVE_ONLY_CSS];
  var ARRAY_MUTATION_METHODS = [
    "pop",
    "push",
    "shift",
    "unshift",
    "reverse",
    "sort",
    "fill",
    "splice",
    "copyWithin"
  ];
  var mutationTrackingDisabled = false;
  function getOriginalArrayMethod(prop) {
    switch (prop) {
      case "pop":
        return ArrayPop;
      case "push":
        return ArrayPush$1;
      case "shift":
        return ArrayShift;
      case "unshift":
        return ArrayUnshift;
      case "reverse":
        return ArrayReverse;
      case "sort":
        return ArraySort;
      case "fill":
        return ArrayFill;
      case "splice":
        return ArraySplice;
      case "copyWithin":
        return ArrayCopyWithin;
    }
  }
  function reportViolation(type, eventId, prop) {
    if (false) {
      logWarnOnce(`Mutating the "${prop}" property on a ${type} is deprecated and will be removed in a future version of LWC. See: https://sfdc.co/template-mutation`);
    }
    report(eventId, { propertyName: prop });
  }
  function reportTemplateViolation(prop) {
    reportViolation("template", "TemplateMutation", prop);
  }
  function reportStylesheetViolation(prop) {
    reportViolation("stylesheet", "StylesheetMutation", prop);
  }
  function warnOnArrayMutation(stylesheets) {
    for (const prop of ARRAY_MUTATION_METHODS) {
      const originalArrayMethod = getOriginalArrayMethod(prop);
      stylesheets[prop] = function arrayMutationWarningWrapper() {
        reportTemplateViolation("stylesheets");
        return originalArrayMethod.apply(this, arguments);
      };
    }
  }
  function warnOnStylesheetFunctionMutation(stylesheet12) {
    for (const prop of STYLESHEET_PROPS) {
      let value = stylesheet12[prop];
      defineProperty(stylesheet12, prop, {
        enumerable: true,
        configurable: true,
        get() {
          return value;
        },
        set(newValue) {
          reportStylesheetViolation(prop);
          value = newValue;
        }
      });
    }
  }
  function trackStylesheetsMutation(stylesheets) {
    traverseStylesheets(stylesheets, (subStylesheets) => {
      if (isArray$1(subStylesheets)) {
        warnOnArrayMutation(subStylesheets);
      } else {
        warnOnStylesheetFunctionMutation(subStylesheets);
      }
    });
  }
  function deepFreeze(stylesheets) {
    traverseStylesheets(stylesheets, (subStylesheets) => {
      freeze(subStylesheets);
    });
  }
  function traverseStylesheets(stylesheets, callback) {
    callback(stylesheets);
    for (let i2 = 0; i2 < stylesheets.length; i2++) {
      const stylesheet12 = stylesheets[i2];
      if (isArray$1(stylesheet12)) {
        traverseStylesheets(stylesheet12, callback);
      } else {
        callback(stylesheet12);
      }
    }
  }
  function trackMutations(tmpl12) {
    if (!isUndefined$1(tmpl12.stylesheets)) {
      trackStylesheetsMutation(tmpl12.stylesheets);
    }
    for (const prop of TEMPLATE_PROPS) {
      let value = tmpl12[prop];
      defineProperty(tmpl12, prop, {
        enumerable: true,
        configurable: true,
        get() {
          return value;
        },
        set(newValue) {
          if (!mutationTrackingDisabled) {
            reportTemplateViolation(prop);
          }
          value = newValue;
        }
      });
    }
    const originalDescriptor = getOwnPropertyDescriptor$1(tmpl12, "stylesheetTokens");
    defineProperty(tmpl12, "stylesheetTokens", {
      enumerable: true,
      configurable: true,
      get: originalDescriptor.get,
      set(value) {
        reportTemplateViolation("stylesheetTokens");
        mutationTrackingDisabled = true;
        originalDescriptor.set.call(this, value);
        mutationTrackingDisabled = false;
      }
    });
  }
  function addLegacyStylesheetTokensShim(tmpl12) {
    defineProperty(tmpl12, "stylesheetTokens", {
      enumerable: true,
      configurable: true,
      get() {
        const { stylesheetToken } = this;
        if (isUndefined$1(stylesheetToken)) {
          return stylesheetToken;
        }
        return {
          hostAttribute: `${stylesheetToken}-host`,
          shadowAttribute: stylesheetToken
        };
      },
      set(value) {
        this.stylesheetToken = isUndefined$1(value) ? void 0 : value.shadowAttribute;
      }
    });
  }
  function freezeTemplate(tmpl12) {
    if (lwcRuntimeFlags.ENABLE_FROZEN_TEMPLATE) {
      freeze(tmpl12);
      if (!isUndefined$1(tmpl12.stylesheets)) {
        deepFreeze(tmpl12.stylesheets);
      }
    } else {
      addLegacyStylesheetTokensShim(tmpl12);
      if (false) {
        trackMutations(tmpl12);
      } else {
        onReportingEnabled(() => {
          trackMutations(tmpl12);
        });
      }
    }
  }
  if (false) {
    init();
  }
  var supportsConstructableStylesheets = isFunction$1(CSSStyleSheet.prototype.replaceSync) && isArray$1(document.adoptedStyleSheets);
  var stylesheetCache = /* @__PURE__ */ new Map();
  if (false) {
    window.__lwcResetGlobalStylesheets = () => {
      stylesheetCache.clear();
    };
  }
  function createFreshStyleElement(content) {
    const elm = document.createElement("style");
    elm.type = "text/css";
    elm.textContent = content;
    elm.setAttribute("data-rendered-by-lwc", "");
    return elm;
  }
  function createStyleElement(content, cacheData) {
    const { element, usedElement } = cacheData;
    if (usedElement) {
      return element.cloneNode(true);
    }
    cacheData.usedElement = true;
    return element;
  }
  function createConstructableStylesheet(content) {
    const stylesheet12 = new CSSStyleSheet();
    stylesheet12.replaceSync(content);
    return stylesheet12;
  }
  function insertConstructableStylesheet(content, target, cacheData, signal) {
    const { adoptedStyleSheets } = target;
    const { stylesheet: stylesheet12 } = cacheData;
    adoptedStyleSheets.push(stylesheet12);
    if (false) {
      if (isUndefined$1(signal)) {
        throw new Error("Expected AbortSignal to be defined in dev mode");
      }
      signal.addEventListener("abort", () => {
        adoptedStyleSheets.splice(adoptedStyleSheets.indexOf(stylesheet12), 1);
        stylesheetCache.delete(content);
      });
    }
  }
  function insertStyleElement(content, target, cacheData, signal) {
    const elm = createStyleElement(content, cacheData);
    target.appendChild(elm);
    if (false) {
      if (isUndefined$1(signal)) {
        throw new Error("Expected AbortSignal to be defined in dev mode");
      }
      signal.addEventListener("abort", () => {
        target.removeChild(elm);
        stylesheetCache.delete(content);
      });
    }
  }
  function getCacheData(content, useConstructableStylesheet) {
    let cacheData = stylesheetCache.get(content);
    if (isUndefined$1(cacheData)) {
      cacheData = {
        stylesheet: void 0,
        element: void 0,
        roots: void 0,
        global: false,
        usedElement: false
      };
      stylesheetCache.set(content, cacheData);
    }
    if (useConstructableStylesheet && isUndefined$1(cacheData.stylesheet)) {
      cacheData.stylesheet = createConstructableStylesheet(content);
    } else if (!useConstructableStylesheet && isUndefined$1(cacheData.element)) {
      cacheData.element = createFreshStyleElement(content);
    }
    return cacheData;
  }
  function insertGlobalStylesheet(content, signal) {
    const cacheData = getCacheData(content, false);
    if (cacheData.global) {
      return;
    }
    cacheData.global = true;
    insertStyleElement(content, document.head, cacheData, signal);
  }
  function insertLocalStylesheet(content, target, signal) {
    const cacheData = getCacheData(content, supportsConstructableStylesheets);
    let { roots } = cacheData;
    if (isUndefined$1(roots)) {
      roots = cacheData.roots = /* @__PURE__ */ new WeakSet();
    } else if (roots.has(target)) {
      return;
    }
    roots.add(target);
    if (supportsConstructableStylesheets) {
      insertConstructableStylesheet(content, target, cacheData, signal);
    } else {
      insertStyleElement(content, target, cacheData, signal);
    }
  }
  function insertStylesheet(content, target, signal) {
    if (isUndefined$1(target)) {
      insertGlobalStylesheet(content, signal);
    } else {
      insertLocalStylesheet(content, target, signal);
    }
  }
  var cachedConstructors = /* @__PURE__ */ new Map();
  var nativeLifecycleElementsToUpgradedByLWC = /* @__PURE__ */ new WeakMap();
  var elementBeingUpgradedByLWC = false;
  var BaseUpgradableConstructor;
  var BaseHTMLElement;
  function createBaseUpgradableConstructor() {
    BaseUpgradableConstructor = class TheBaseUpgradableConstructor extends HTMLElement {
      constructor(upgradeCallback, useNativeLifecycle) {
        super();
        if (useNativeLifecycle) {
          nativeLifecycleElementsToUpgradedByLWC.set(this, elementBeingUpgradedByLWC);
        }
        if (elementBeingUpgradedByLWC) {
          upgradeCallback(this);
        }
      }
      connectedCallback() {
        if (isTrue(nativeLifecycleElementsToUpgradedByLWC.get(this))) {
          connectRootElement(this);
        }
      }
      disconnectedCallback() {
        if (isTrue(nativeLifecycleElementsToUpgradedByLWC.get(this))) {
          disconnectRootElement(this);
        }
      }
      formAssociatedCallback(form) {
        runFormAssociatedCallback(this, form);
      }
      formDisabledCallback(disabled) {
        runFormDisabledCallback(this, disabled);
      }
      formResetCallback() {
        runFormResetCallback(this);
      }
      formStateRestoreCallback(state, reason) {
        runFormStateRestoreCallback(this, state, reason);
      }
    };
    BaseHTMLElement = HTMLElement;
  }
  var createUpgradableConstructor = (isFormAssociated) => {
    if (HTMLElement !== BaseHTMLElement) {
      createBaseUpgradableConstructor();
    }
    class UpgradableConstructor extends BaseUpgradableConstructor {
    }
    if (isFormAssociated) {
      UpgradableConstructor.formAssociated = isFormAssociated;
    }
    return UpgradableConstructor;
  };
  function getUpgradableConstructor(tagName, isFormAssociated) {
    let UpgradableConstructor = cachedConstructors.get(tagName);
    if (isUndefined$1(UpgradableConstructor)) {
      if (!isUndefined$1(customElements.get(tagName))) {
        throw new Error(`Unexpected tag name "${tagName}". This name is a registered custom element, preventing LWC to upgrade the element.`);
      }
      UpgradableConstructor = createUpgradableConstructor(isFormAssociated);
      customElements.define(tagName, UpgradableConstructor);
      cachedConstructors.set(tagName, UpgradableConstructor);
    }
    return UpgradableConstructor;
  }
  var createCustomElement = (tagName, upgradeCallback, useNativeLifecycle, isFormAssociated) => {
    const UpgradableConstructor = getUpgradableConstructor(tagName, isFormAssociated);
    if (Boolean(UpgradableConstructor.formAssociated) !== isFormAssociated) {
      throw new Error(`<${tagName}> was already registered with formAssociated=${UpgradableConstructor.formAssociated}. It cannot be re-registered with formAssociated=${isFormAssociated}. Please rename your component to have a different name than <${tagName}>`);
    }
    elementBeingUpgradedByLWC = true;
    try {
      return new UpgradableConstructor(upgradeCallback, useNativeLifecycle);
    } finally {
      elementBeingUpgradedByLWC = false;
    }
  };
  function rendererFactory(baseRenderer) {
    if (typeof rendererFactory === "function" && (typeof lwcRuntimeFlags !== "object" || !lwcRuntimeFlags?.DISABLE_RENDERER_FACTORY_GUARD)) {
      const seal2 = /* @__PURE__ */ Symbol.for("@lwc/engine-dom:rendererFactory:sealed");
      if (Object.prototype.hasOwnProperty.call(rendererFactory, seal2)) {
        throw new Error("Cannot call rendererFactory more than once.");
      }
      Object.defineProperty(rendererFactory, seal2, { value: true });
    }
    const renderer2 = (function(exports) {
      function invariant2(value, msg) {
        if (!value) {
          throw new Error(`Invariant Violation: ${msg}`);
        }
      }
      function isTrue$12(value, msg) {
        if (!value) {
          throw new Error(`Assert Violation: ${msg}`);
        }
      }
      function isFalse$12(value, msg) {
        if (value) {
          throw new Error(`Assert Violation: ${msg}`);
        }
      }
      function fail2(msg) {
        throw new Error(msg);
      }
      var assert3 = /* @__PURE__ */ Object.freeze({
        __proto__: null,
        fail: fail2,
        invariant: invariant2,
        isFalse: isFalse$12,
        isTrue: isTrue$12
      });
      const {
        /** Detached {@linkcode Object.getOwnPropertyDescriptors}; see {@link https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/getOwnPropertyDescriptors MDN Reference}. */
        getOwnPropertyDescriptors: getOwnPropertyDescriptors2
      } = Object;
      function isUndefined2(obj) {
        return obj === void 0;
      }
      function isNull2(obj) {
        return obj === null;
      }
      const ElementDescriptors2 = getOwnPropertyDescriptors2(Element.prototype);
      const ElementAttachShadow = ElementDescriptors2.attachShadow.value;
      const ElementShadowRootGetter = ElementDescriptors2.shadowRoot.get;
      class WireContextSubscriptionEvent extends CustomEvent {
        constructor(adapterToken, { setNewContext, setDisconnectedCallback }) {
          super(adapterToken, {
            bubbles: true,
            composed: true
          });
          this.setNewContext = setNewContext;
          this.setDisconnectedCallback = setDisconnectedCallback;
        }
      }
      function registerContextConsumer(elm, adapterContextToken, subscriptionPayload) {
        dispatchEvent(elm, new WireContextSubscriptionEvent(adapterContextToken, subscriptionPayload));
      }
      function registerContextProvider(elm, adapterContextToken, onContextSubscription) {
        const listener = ((evt) => {
          const { setNewContext, setDisconnectedCallback } = evt;
          if (onContextSubscription({
            setNewContext,
            setDisconnectedCallback
          })) {
            evt.stopImmediatePropagation();
          }
        });
        addEventListener(elm, adapterContextToken, listener);
        return () => removeEventListener(elm, adapterContextToken, listener);
      }
      function cloneNode(node, deep) {
        return node.cloneNode(deep);
      }
      function createElement2(tagName, namespace) {
        return isUndefined2(namespace) ? document.createElement(tagName) : document.createElementNS(namespace, tagName);
      }
      function createText(content) {
        return document.createTextNode(content);
      }
      function createComment(content) {
        return document.createComment(content);
      }
      function createFragment(html) {
        const template = document.createElement("template");
        template.innerHTML = html;
        return template.content.firstChild;
      }
      function insert(node, parent, anchor) {
        parent.insertBefore(node, anchor);
      }
      function remove(node, parent) {
        parent.removeChild(node);
      }
      function nextSibling(node) {
        return node.nextSibling;
      }
      function previousSibling(node) {
        return node.previousSibling;
      }
      function getParentNode(node) {
        return node.parentNode;
      }
      function attachShadow(element, options) {
        const shadowRoot = ElementShadowRootGetter.call(element);
        if (!isNull2(shadowRoot)) {
          return shadowRoot;
        }
        return ElementAttachShadow.call(element, options);
      }
      function setText(node, content) {
        node.nodeValue = content;
      }
      function getProperty(node, key) {
        return node[key];
      }
      function setProperty(node, key, value) {
        node[key] = value;
      }
      function getAttribute(element, name, namespace) {
        return isUndefined2(namespace) ? element.getAttribute(name) : element.getAttributeNS(namespace, name);
      }
      function setAttribute(element, name, value, namespace) {
        return isUndefined2(namespace) ? element.setAttribute(name, value) : element.setAttributeNS(namespace, name, value);
      }
      function removeAttribute(element, name, namespace) {
        if (isUndefined2(namespace)) {
          element.removeAttribute(name);
        } else {
          element.removeAttributeNS(namespace, name);
        }
      }
      function addEventListener(target, type, callback, options) {
        target.addEventListener(type, callback, options);
      }
      function removeEventListener(target, type, callback, options) {
        target.removeEventListener(type, callback, options);
      }
      function dispatchEvent(target, event) {
        return target.dispatchEvent(event);
      }
      function getClassList(element) {
        return element.classList;
      }
      function setCSSStyleProperty(element, name, value, important) {
        element.style.setProperty(name, value, important ? "important" : "");
      }
      function getBoundingClientRect(element) {
        return element.getBoundingClientRect();
      }
      function querySelector(element, selectors) {
        return element.querySelector(selectors);
      }
      function querySelectorAll2(element, selectors) {
        return element.querySelectorAll(selectors);
      }
      function getElementsByTagName(element, tagNameOrWildCard) {
        return element.getElementsByTagName(tagNameOrWildCard);
      }
      function getElementsByClassName(element, names) {
        return element.getElementsByClassName(names);
      }
      function getChildren(element) {
        return element.children;
      }
      function getChildNodes(element) {
        return element.childNodes;
      }
      function getFirstChild(element) {
        return element.firstChild;
      }
      function getFirstElementChild(element) {
        return element.firstElementChild;
      }
      function getLastChild(element) {
        return element.lastChild;
      }
      function getLastElementChild(element) {
        return element.lastElementChild;
      }
      function isConnected(node) {
        return node.isConnected;
      }
      function assertInstanceOfHTMLElement(elm, msg) {
        assert3.invariant(elm instanceof HTMLElement, msg);
      }
      function ownerDocument(element) {
        return element.ownerDocument;
      }
      function getTagName(elm) {
        return elm.tagName;
      }
      function getStyle(elm) {
        return elm.style;
      }
      function attachInternals(elm) {
        return attachInternalsFunc.call(elm);
      }
      const attachInternalsFunc = typeof ElementInternals !== "undefined" ? HTMLElement.prototype.attachInternals : () => {
        throw new Error("attachInternals API is not supported in this browser environment.");
      };
      exports.addEventListener = addEventListener;
      exports.assertInstanceOfHTMLElement = assertInstanceOfHTMLElement;
      exports.attachInternals = attachInternals;
      exports.attachShadow = attachShadow;
      exports.cloneNode = cloneNode;
      exports.createComment = createComment;
      exports.createElement = createElement2;
      exports.createFragment = createFragment;
      exports.createText = createText;
      exports.dispatchEvent = dispatchEvent;
      exports.getAttribute = getAttribute;
      exports.getBoundingClientRect = getBoundingClientRect;
      exports.getChildNodes = getChildNodes;
      exports.getChildren = getChildren;
      exports.getClassList = getClassList;
      exports.getElementsByClassName = getElementsByClassName;
      exports.getElementsByTagName = getElementsByTagName;
      exports.getFirstChild = getFirstChild;
      exports.getFirstElementChild = getFirstElementChild;
      exports.getLastChild = getLastChild;
      exports.getLastElementChild = getLastElementChild;
      exports.getParentNode = getParentNode;
      exports.getProperty = getProperty;
      exports.getStyle = getStyle;
      exports.getTagName = getTagName;
      exports.insert = insert;
      exports.isConnected = isConnected;
      exports.nextSibling = nextSibling;
      exports.ownerDocument = ownerDocument;
      exports.previousSibling = previousSibling;
      exports.querySelector = querySelector;
      exports.querySelectorAll = querySelectorAll2;
      exports.registerContextConsumer = registerContextConsumer;
      exports.registerContextProvider = registerContextProvider;
      exports.remove = remove;
      exports.removeAttribute = removeAttribute;
      exports.removeEventListener = removeEventListener;
      exports.setAttribute = setAttribute;
      exports.setCSSStyleProperty = setCSSStyleProperty;
      exports.setProperty = setProperty;
      exports.setText = setText;
      return exports;
    })({});
    Object.setPrototypeOf(renderer2, baseRenderer);
    return renderer2;
  }
  var startTrackingMutations = noop;
  var stopTrackingMutations = noop;
  var renderer = assign(
    // The base renderer will invoke the factory with null and assign additional properties that are
    // shared across renderers
    rendererFactory(null),
    // Properties that are either not required to be sandboxed or rely on a globally shared information
    {
      // insertStyleSheet implementation shares a global cache of stylesheet data
      insertStylesheet,
      // relies on a shared global cache
      createCustomElement,
      defineCustomElement: getUpgradableConstructor,
      isSyntheticShadowDefined: hasOwnProperty$1.call(Element.prototype, KEY__SHADOW_TOKEN),
      startTrackingMutations,
      stopTrackingMutations
    }
  );
  var ElementDescriptors = getOwnPropertyDescriptors(Element.prototype);
  ElementDescriptors.attachShadow.value;
  ElementDescriptors.shadowRoot.get;
  var _Node$1 = Node;
  var ConnectingSlot = /* @__PURE__ */ new WeakMap();
  var DisconnectingSlot = /* @__PURE__ */ new WeakMap();
  function callNodeSlot(node, slot) {
    if (false) {
      assert2.isTrue(node, `callNodeSlot() should not be called for a non-object`);
    }
    const fn = slot.get(node);
    if (!isUndefined$1(fn)) {
      fn(node);
    }
    return node;
  }
  var monkeyPatched = false;
  function monkeyPatchDomAPIs() {
    if (monkeyPatched) {
      return;
    }
    monkeyPatched = true;
    const { appendChild, insertBefore, removeChild, replaceChild } = _Node$1.prototype;
    assign(_Node$1.prototype, {
      appendChild(newChild) {
        const appendedNode = appendChild.call(this, newChild);
        return callNodeSlot(appendedNode, ConnectingSlot);
      },
      insertBefore(newChild, referenceNode) {
        if (false) {
          console.warn("insertBefore should be called with 2 arguments. Calling with only 1 argument is not supported.");
        }
        const insertedNode = insertBefore.call(this, newChild, referenceNode);
        return callNodeSlot(insertedNode, ConnectingSlot);
      },
      removeChild(oldChild) {
        const removedNode = removeChild.call(this, oldChild);
        return callNodeSlot(removedNode, DisconnectingSlot);
      },
      replaceChild(newChild, oldChild) {
        const replacedNode = replaceChild.call(this, newChild, oldChild);
        callNodeSlot(replacedNode, DisconnectingSlot);
        callNodeSlot(newChild, ConnectingSlot);
        return replacedNode;
      }
    });
  }
  if (false) {
    monkeyPatchDomAPIs();
  }
  function createElement(sel, options) {
    if (!isObject(options) || isNull(options)) {
      throw new TypeError(`"createElement" function expects an object as second parameter but received "${toString(options)}".`);
    }
    const Ctor = options.is;
    if (!isFunction$1(Ctor)) {
      throw new TypeError(`"createElement" function expects an "is" option with a valid component constructor.`);
    }
    const { createCustomElement: createCustomElement2 } = renderer;
    const tagName = StringToLowerCase.call(sel);
    const useNativeCustomElementLifecycle = !lwcRuntimeFlags.DISABLE_NATIVE_CUSTOM_ELEMENT_LIFECYCLE;
    const isFormAssociated = shouldBeFormAssociated(Ctor);
    const upgradeCallback = (elm) => {
      createVM(elm, Ctor, renderer, {
        tagName,
        mode: options.mode !== "closed" ? "open" : "closed",
        owner: null
      });
      if (!useNativeCustomElementLifecycle) {
        monkeyPatchDomAPIs();
        ConnectingSlot.set(elm, connectRootElement);
        DisconnectingSlot.set(elm, disconnectRootElement);
      }
    };
    return createCustomElement2(tagName, upgradeCallback, useNativeCustomElementLifecycle, isFormAssociated);
  }
  function clearNode(node) {
    const childNodes = renderer.getChildNodes(node);
    for (let i2 = childNodes.length - 1; i2 >= 0; i2--) {
      renderer.remove(childNodes[i2], node);
    }
  }
  function buildCustomElementConstructor(Ctor) {
    var _a;
    const HtmlPrototype = getComponentHtmlPrototype(Ctor);
    const { observedAttributes } = HtmlPrototype;
    const { attributeChangedCallback } = HtmlPrototype.prototype;
    return _a = class extends HTMLElement {
      constructor() {
        super();
        if (!isNull(this.shadowRoot)) {
          if (false) {
            console.warn(`Found an existing shadow root for the custom element "${Ctor.name}". Call \`hydrateComponent\` instead.`);
          }
          clearNode(this.shadowRoot);
        }
        const { shadowMode, renderMode } = computeShadowAndRenderMode(Ctor, renderer);
        const isNativeShadow = renderMode === 1 && shadowMode === 0;
        if (!isNativeShadow && this.childNodes.length > 0) {
          if (false) {
            console.warn(`Light DOM and synthetic shadow custom elements cannot have child nodes. Ensure the element is empty, including whitespace.`);
          }
          clearNode(this);
        }
        createVM(this, Ctor, renderer, {
          mode: "open",
          owner: null,
          tagName: this.tagName
        });
      }
      connectedCallback() {
        connectRootElement(this);
      }
      disconnectedCallback() {
        disconnectRootElement(this);
      }
      attributeChangedCallback(name, oldValue, newValue) {
        if (!lwcRuntimeFlags.ENABLE_LEGACY_ATTRIBUTE_CHANGED_CALLBACK || this instanceof BaseBridgeElement) {
          attributeChangedCallback.call(this, name, oldValue, newValue);
        }
      }
      formAssociatedCallback(form) {
        runFormAssociatedCallback(this, form);
      }
      formDisabledCallback(disabled) {
        runFormDisabledCallback(this, disabled);
      }
      formResetCallback() {
        runFormResetCallback(this);
      }
      formStateRestoreCallback(state, reason) {
        runFormStateRestoreCallback(this, state, reason);
      }
    }, _a.observedAttributes = observedAttributes, // Note CustomElementConstructor is not upgraded by LWC and inherits directly from HTMLElement which means it calls the native
    // attachInternals API.
    _a.formAssociated = Boolean(Ctor.formAssociated), _a;
  }
  var ComponentConstructorToCustomElementConstructorMap = /* @__PURE__ */ new Map();
  function getCustomElementConstructor(Ctor) {
    if (Ctor === LightningElement) {
      throw new TypeError(`Invalid Constructor. LightningElement base class can't be claimed as a custom element.`);
    }
    let ce = ComponentConstructorToCustomElementConstructorMap.get(Ctor);
    if (isUndefined$1(ce)) {
      ce = buildCustomElementConstructor(Ctor);
      ComponentConstructorToCustomElementConstructorMap.set(Ctor, ce);
    }
    return ce;
  }
  defineProperty(LightningElement, "CustomElementConstructor", {
    get() {
      return getCustomElementConstructor(this);
    }
  });
  freeze(LightningElement);
  seal(LightningElement.prototype);

  // myedd-app/modules/c/scpLogin/scpLogin.css
  function stylesheet(token, useActualHostSelector, useNativeDirPseudoclass) {
    var shadowSelector = token ? "[" + token + "]" : "";
    var hostSelector = token ? "[" + token + "-host]" : "";
    var suffixToken = token ? "-" + token : "";
    return [useActualHostSelector ? ":host {" : hostSelector + " {", "display: grid;grid-template-rows: auto 1fr auto;grid-template-columns: 100%;min-height: 100vh;min-height: 100svh;}a", shadowSelector, " {font-size: 20px;}.row", shadowSelector, " {display: flex;gap: 170px;max-width: 1250px;margin: 0 auto;}.col", shadowSelector, " {flex: 1 1 0%;max-width: 600px;min-width: 0;}.left-section", shadowSelector, " {margin-right: 0px !important;padding-right: 0px !important;padding-left: 0px !important;}.right-section", shadowSelector, " {margin-left: 0px !important;padding-left: 0px !important;padding-right: 0px !important;max-width: 480px !important;}.container", shadowSelector, " {padding: 0px 0px 0px 0px !important;margin-bottom: 28px !important;}.forget-pwd", shadowSelector, ",label", shadowSelector, " {margin-bottom: 8px;}p", shadowSelector, " {font-size: 24px;font-family: var(--site-body-font) !important;font-weight: 400;color: #333333;}.white-font", shadowSelector, " {color: #FFFFFF;}.help-text", shadowSelector, " {font-weight: 500;}.right-section", shadowSelector, " p", shadowSelector, " {font-size: 20px;}h1", shadowSelector, " {line-height: 60px;font-family: var(--site-header-font) !important;font-size: 50px;font-weight: 600;margin-bottom: 12px;color: #FFFFFF;}.error-or-email-expired", shadowSelector, " {line-height: 44px;font-family: var(--site-header-font) !important;font-size: 36px;letter-spacing: 0.3px;color: #333333;}h2", shadowSelector, " {padding-top: 36px;font-size: 36px;line-height: 44px;letter-spacing: 0.3px;font-family: var(--site-header-font) !important;margin-bottom: 28px;font-weight: 700;}.login-bg", shadowSelector, " {align-items: center;justify-content: center;background-image: url('/sfsites/c/resource/ca_images/myEDD-BG-2.png');background-size: cover;background: #FFFFFF;}.loginleftimg", shadowSelector, " {--h-wide: 600;--h-narrow: 600;max-width: 600px;width: 100%;object-fit: cover;display: flex;transform: scale(1.35);object-position: center bottom;transform-origin: center bottom;min-height: clamp(\n calc(var(--h-wide) * 1px),\n calc(var(--h-wide) * 1px + (var(--h-narrow) - var(--h-wide)) * (1440px - 100vw) / 255),\n calc(var(--h-narrow) * 1px)\n );}:lang(hy)", shadowSelector, " .loginleftimg", shadowSelector, " {--h-narrow: 1200;--h-wide: 800}:lang(ko)", shadowSelector, " .loginleftimg", shadowSelector, " {--h-wide: 650;--h-narrow: 680}:lang(es)", shadowSelector, " .loginleftimg", shadowSelector, " {--h-wide: 650;--h-narrow: 680}:lang(tl)", shadowSelector, " .loginleftimg", shadowSelector, " {--h-wide: 650;--h-narrow: 750}:lang(vi)", shadowSelector, " .loginleftimg", shadowSelector, " {--h-wide: 650;--h-narrow: 750}.swoosh", shadowSelector, " {position: absolute;bottom: 0;left: 0;width: 100%;height: auto;display: block;pointer-events: none;}.edd-mr-bottom", shadowSelector, " {margin-bottom: 28px;}.edd-btn", shadowSelector, " {border-radius: 15px;padding: 15px 22px;min-width: 196px;height: 60px;font-family: var(--site-body-font) !important;;font-weight: 500;font-size: 20px;line-height: 26px;letter-spacing: 0.7px;}.edd-mr-top", shadowSelector, " {margin-top: 40px;}.login-bg-non", shadowSelector, " {background: #fff;}.forget-pwd", shadowSelector, " {display: inline-block;margin-bottom: 8px;font-family: var(--site-body-font) !important;font-weight: 400;font-size: 20px;line-height: 30px;letter-spacing: 0.3px;color: #046B99;text-decoration-line: underline;}c-card", shadowSelector, " {--card-header-font-family: var(--site-body-font) !important;--card-header-font-weight: 500;--card-header-font-size: 24px;--card-header-font-size-mobile: 22px;--card-header-line-height: 30px;--card-header-letter-spacing: 0.3px;--card-body-font-family: var(--site-body-font) !important;--card-body-font-weight: 400;--card-body-font-size: 20px;--card-body-line-height: 30px;--card-body-letter-spacing: 0.3px;}c-input-email", shadowSelector, " {--input-label-font-family: var(--site-body-font) !important;--input-label-font-weight: 700;--input-label-font-size: 20px;--input-label-line-height: 30px;--input-label-letter-spacing: 0.3px;--input-label-color: #333333;}c-input-password", shadowSelector, " {--input-label-font-family: var(--site-body-font) !important;--input-label-font-weight: 700;--input-label-font-size: 20px;--input-label-line-height: 30px;--input-label-letter-spacing: 0.3px;--input-label-color: #333333;--password-toggle-font-family: var(--site-body-font) !important;--password-toggle-font-weight: 400;--password-toggle-font-size: 20px;--password-toggle-line-height: 18px;--password-toggle-letter-spacing: 0.3px;--password-toggle-color: #006892;--password-icon-color: #006892;--password-icon-size: 35px;--password-icon-line-height: 35px;}.text-size", shadowSelector, " {line-height: 100%;margin-bottom: 10px;}.login-image-container", shadowSelector, " {position: relative;max-width: 600px;height: 100%;overflow: hidden;}.mobile-image-container", shadowSelector, " {position: relative;width: 100%;height: auto;overflow: hidden;}.message-container", shadowSelector, " {width: 100%;height: auto;}.welcome-message-container", shadowSelector, " {width: 100%;height: auto;}.body-message-container", shadowSelector, " {height: auto;margin-top: 24px;}.login-text-overlay", shadowSelector, " {position: absolute;top: 0;left: 0;width: 100%;height: 100%;display: flex;flex-direction: column;justify-content: left;align-items: flex-start;color: #fff;box-sizing: border-box;padding: 36px 28px 352px;}.loginleftimg-sm", shadowSelector, " {min-width: 100% !important;aspect-ratio: 2/1;height: auto;object-fit: cover;object-position: center bottom;transform-origin: center bottom;flex-direction: column;justify-content: flex-end;transform: scale(1.35);}.swoosh-sm", shadowSelector, " {position: absolute;bottom: 0;left: 0;width: 100%;height: auto;display: block;object-fit: cover;object-position: top;pointer-events: none;aspect-ratio: 400/57;}@media only screen and (min-width : 300px) {.left-div-form", shadowSelector, " {margin: 35px 0 50px;}}@media only screen and (min-width: 1024px) {.left-div-form", shadowSelector, ", .right-div-form", shadowSelector, " {margin: 26px 0 50px;}.right-div-form", shadowSelector, " {padding-right: 1%;}}@media only screen and (max-width: 991px) {.col", shadowSelector, " {flex: auto;}.row", shadowSelector, " {gap: 0px !important;column-gap: 0px !important;}.form-element", shadowSelector, " {max-width: 100%;}.illustration-height", shadowSelector, " {margin-top: 16px;margin-bottom: 16px;}h1", shadowSelector, " {line-height: 60px;letter-spacing: 0.3px;margin-bottom: 24px;color: #333333;}.container", shadowSelector, " {padding-top: 36px !important;margin-bottom: 0px !important;flex: 1;}.right-section", shadowSelector, " {max-width: 100% !important;width: 100% !important;}.login-bg", shadowSelector, " {display: flex;flex-direction: column;}.loginleftimg-sm", shadowSelector, " {flex: none;}h2", shadowSelector, " {padding-top: 12.5px;}}@media only screen and (max-width : 768px) {.left-div-form", shadowSelector, " {margin-bottom: 0px;}.edd-form-information", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 27px;}h1", shadowSelector, " {font-size: 36px;line-height: 48px;letter-spacing: 0.3px;margin-bottom: 24px;color: #333333;}.error-or-email-expired", shadowSelector, " {font-size: 32px;line-height: 40px;letter-spacing: 0.3px;}h2", shadowSelector, " {font-size: 32px;line-height: 40px;margin-bottom: 28px;padding-top: 0px;}.error-info-mobile", shadowSelector, " {display: block;}.error-info-desktop", shadowSelector, " {display: block;}.forget-pwd", shadowSelector, " {letter-spacing: 0.3px;}.text-size", shadowSelector, " {line-height: 100%;letter-spacing: 0.3px;}.edd-mr-top-bottom", shadowSelector, " {margin-top: 35px !important;margin-bottom: 35px !important;}.edd-mr-top", shadowSelector, " {margin-top: 0px;}.login-text", shadowSelector, " {font-family : var(--site-header-font) !important;font-weight: 700;font-size: 32px;}}@media only screen and (min-width : 768px) {.error-info-mobile", shadowSelector, " {display: none;}.error-info-desktop", shadowSelector, " {display: block;}.edd-mr-top-bottom", shadowSelector, " {margin-top: 26px !important;margin-bottom: 34px !important;}.login-text", shadowSelector, " {font-family : var(--site-header-font) !important;font-weight: 700;font-size: 36px;}}@media only screen and (min-width : 1270px) {}@media screen and (max-width : 768px) {.container", shadowSelector, " {padding: 36px 28px 28px 28px !important;}.edd-body", shadowSelector, " {max-width: 484px !important;}}@media (max-width: 1199px) {.loginleftimg", shadowSelector, " {transform: scale(1.15);}}"].join("");
  }
  var scpLogin_default = [stylesheet];

  // lwc-empty:empty-scoped
  var empty_scoped_default = void 0;

  // myedd-app/modules/c/globalHeader/globalHeader.css
  function stylesheet2(token, useActualHostSelector, useNativeDirPseudoclass) {
    var shadowSelector = token ? "[" + token + "]" : "";
    var hostSelector = token ? "[" + token + "-host]" : "";
    var suffixToken = token ? "-" + token : "";
    return (useActualHostSelector ? ":host {" : hostSelector + " {") + "display: block;}";
  }
  var globalHeader_default = [stylesheet2];

  // myedd-app/modules/c/scpTimer/scpTimer.css
  function stylesheet3(token, useActualHostSelector, useNativeDirPseudoclass) {
    var shadowSelector = token ? "[" + token + "]" : "";
    var hostSelector = token ? "[" + token + "-host]" : "";
    var suffixToken = token ? "-" + token : "";
    return (useActualHostSelector ? ":host {" : hostSelector + " {") + "display: none;}";
  }
  var scpTimer_default = [stylesheet3];

  // myedd-app/modules/c/scpTimer/scpTimer.html
  var stc0 = [];
  function tmpl($api, $cmp, $slotset, $ctx) {
    return stc0;
  }
  var scpTimer_default2 = registerTemplate(tmpl);
  tmpl.stylesheets = [];
  tmpl.stylesheetToken = "lwc-7pss4fthfm9";
  if (scpTimer_default) {
    tmpl.stylesheets.push.apply(tmpl.stylesheets, scpTimer_default);
  }
  if (empty_scoped_default) {
    tmpl.stylesheets.push.apply(tmpl.stylesheets, empty_scoped_default);
  }
  freezeTemplate(tmpl);

  // myedd-app/modules/c/scpTimer/scpTimer.js
  var ScpTimer = class extends LightningElement {
    constructor(...args) {
      super(...args);
      this.count = void 0;
      this.pageName = void 0;
    }
    /*LWC compiler v9.7.1*/
  };
  registerDecorators(ScpTimer, {
    publicProps: {
      count: {
        config: 0
      },
      pageName: {
        config: 0
      }
    }
  });
  var __lwc_component_class_internal = registerComponent(ScpTimer, {
    tmpl: scpTimer_default2,
    sel: "c-scp-timer",
    apiVersion: 66
  });
  var scpTimer_default3 = __lwc_component_class_internal;

  // myedd-app/modules/c/alertBanner/alertBanner.css
  function stylesheet4(token, useActualHostSelector, useNativeDirPseudoclass) {
    var shadowSelector = token ? "[" + token + "]" : "";
    var hostSelector = token ? "[" + token + "-host]" : "";
    var suffixToken = token ? "-" + token : "";
    return [useActualHostSelector ? ":host {" : hostSelector + " {", "--edd-primary-color: #046B99;--edd-default-font-color: #333333;--edd-primary-font-color: #FFFFFF;--edd-default-font-size: 20px;--edd-default-font-family: 'Public Sans', sans-serif;--edd-danger-color: #D24532;--edd-input-focus-color: #9746FF;--edd-secondary-button-color: #555555;--edd-understated-color: #E1F2F7;--edd-success-color: #16872E;--edd-warning-color: #FDB81E;--edd-btn-default-border-color: #555555;--edd-hover-color: #B55E00;--edd-secondary-font-family: 'Bree Serif', sans-serif;--edd-default-letter-spacing: 0.3px;--edd-default-line-height: 30px;--edd-default-line-height-mobile: 30px;}", shadowSelector, "{font-family: var(--edd-default-font-family);font-size: var(--edd-default-font-size);color: var(--edd-default-font-color);line-height: var(--edd-default-line-height);letter-spacing: var(--edd-default-letter-spacing);}.container-fluid", shadowSelector, " {background-color: rgb(255, 255, 255);}.edd-form-information", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .edd-mr-bottom-header", shadowSelector, " {margin-bottom: 30px;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 45px;}.edd-mr-top-bottom", shadowSelector, " {margin-top: 30px !important;margin-bottom: 30px !important;}h1", shadowSelector, ", h2", shadowSelector, ", h3", shadowSelector, ", h4", shadowSelector, ", h5", shadowSelector, ", h6", shadowSelector, ", button", shadowSelector, ", button", shadowSelector, " label", shadowSelector, " {font-family: var(--edd-secondary-font-family);}button", shadowSelector, " label", shadowSelector, " {color: var(--edd-primary-font-color);font-weight: normal;}a", shadowSelector, " {color: var(--edd-primary-color);background-image: linear-gradient(to right, var(--edd-primary-color) 50%, transparent 50%);background-repeat: repeat-x;background-size: 2px 1px;background-position: center bottom 4%;background-origin: padding-box;text-decoration: none !important;}.form-select", shadowSelector, ' {background-image: url("/sfsites/c/resource/ca_icons/caret-down-solid.svg") !important;}.white-background', shadowSelector, " {background-color: rgb(255, 255, 255);}.white-text", shadowSelector, " {color: rgb(255, 255, 255);}.edd-required", shadowSelector, " {color: var(--edd-danger-color);font-weight: bold;font-size: 20px;line-height: unset;}.form-group", shadowSelector, " {margin-bottom: unset;}.left-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0px 0px 28px;}.center-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0px 0px 20px;}.edd-form", shadowSelector, " .edd-link-bottom", shadowSelector, " {padding: 0px 0px 35px;}.edd-body", shadowSelector, " {min-height: 600px;}.required-label", shadowSelector, " {color: var(--edd-danger-color) !important;font-weight: bold;}.slds-form-element__help", shadowSelector, ", .slds-form-element__helper", shadowSelector, ' {--bs-text-opacity: 1;color: rgba(var(--bs-danger-rgb), var(--bs-text-opacity)) !important;font-family: var(--edd-default-font-family) !important;font-size: var(--edd-default-font-size) !important;}input:not([type="checkbox"], [type="radio"])', shadowSelector, ", select", shadowSelector, " {height: 60px;border-radius: 15px;border: 1px solid rgb(136, 136, 136);margin-bottom: 8px;margin-top: 8px;}.form-control:focus", shadowSelector, ", .form-select:focus", shadowSelector, " {box-shadow: unset !important;}input:focus", shadowSelector, ", .edd-input:focus", shadowSelector, " {border: 2px solid rgb(151, 70, 255);outline: unset !important;}.edd-btn:focus", shadowSelector, " {}.edd-password-toggle", shadowSelector, " {float: right;font-size: 20px;cursor: pointer;display: flex;align-items: center;justify-content: unset;position: relative;width: 79px;color: rgb(0, 104, 146);line-height: 18px;}.ca-gov-icon-eye", shadowSelector, '::before {content: "\uE91F";color: rgb(0, 104, 146);font-size: 30px;line-height: 45px;}.ca-gov-icon-eye-slash', shadowSelector, " {color: rgb(0, 104, 146);font-size: 30px;}.card-default", shadowSelector, " {background-color: var(--edd-default-color);}.card-understated", shadowSelector, " {background-color: var(--edd-understated-color);}.card-error", shadowSelector, " {background-color: var(--edd-danger-color);color: white !important;}.card-success", shadowSelector, " {background-color: var(--edd-success-color);color: white !important;}.card-primary", shadowSelector, " {background-color: var(--edd-primary-color);color: white !important;}.card-warning", shadowSelector, " {background-color: var(--edd-warning-color);color: rgb(51, 51, 51) !important;}.card-understated2", shadowSelector, " {background-color: var(--edd-understated-color);}.card-style", shadowSelector, " {min-height: 2.625rem;font-size: 16px;padding-top: 0.5em;}.card-body", shadowSelector, " {font-size: 16px;}.card-default-border", shadowSelector, " {border-color: var(--edd-default-color);}.card-understated-border", shadowSelector, " {border-color: var(--edd-understated-color);}.card-error-border", shadowSelector, " {border-color: var(--edd-danger-color);}.card-success-border", shadowSelector, " {border-color: var(--edd-success-color);}.card-primary-border", shadowSelector, " {border-color: rgb(23, 162, 184);}.card-warning-border", shadowSelector, " {border-color: var(--edd-warning-color);}.card-understated2-border", shadowSelector, " {border-color: var(--edd-understated-color);}.padding-after-icon", shadowSelector, " {padding-right: 0.5rem;}.edd-btn", shadowSelector, " {border-radius: 15px;min-height: 60px;padding: 15px 22px;}.edd-btn", shadowSelector, ", .edd-btn-large", shadowSelector, " {width: 100%;font-size: 21px;}.btn:focus", shadowSelector, " {border-width: medium;border-style: none;border-color: currentcolor;border-image: none;}.edd-btn-primary", shadowSelector, " {color: var(--edd-primary-font-color);background-color: var(--edd-primary-color);border: 1px solid var(--edd-primary-color);}.edd-btn-primary:hover", shadowSelector, " {color: rgb(255, 255, 255);background-color: rgb(3, 83, 118);border: 1px solid rgb(3, 83, 118);}.edd-btn-secondary", shadowSelector, " {color: var(--edd-secondary-button-color);background-color: whitesmoke;border: 1px solid var(--edd-secondary-button-color);}.edd-btn-secondary:hover", shadowSelector, " {color: rgb(2, 55, 78);background-color: rgb(255, 255, 255);border: 1px solid rgb(0, 0, 0);}button", shadowSelector, " .edd-icon", shadowSelector, " {color: rgb(255, 255, 255);padding-right: 13px;font-size: 30px !important;}.valid", shadowSelector, ", .valid", shadowSelector, " i", shadowSelector, ", .valid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-success-color);}.invalid", shadowSelector, ", .invalid", shadowSelector, " i", shadowSelector, ", .invalid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-danger-color);}@media only screen and (min-width: 300px) {.left-div-form", shadowSelector, " {margin: 31px 0px 50px;}.bottom-footer", shadowSelector, " {text-align: center;}}@media only screen and (max-width: 400px) {.edd-btn", shadowSelector, " label", shadowSelector, " {word-break: break-word;}}@media only screen and (min-width: 768px) {.left-div-form", shadowSelector, " {margin: 42px 0px 50px;}.edd-btn", shadowSelector, " {min-width: 8.125rem;width: auto;}.edd-btn-large", shadowSelector, " {min-height: 44px;height: auto;min-width: 220px;width: auto;}.bottom-footer", shadowSelector, " {text-align: start;}.help-links", shadowSelector, " li", shadowSelector, " {padding-right: 30px;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-right: 1rem !important;margin-bottom: 0.5rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-left: 1rem !important;margin-bottom: 0.5rem !important;}}@media only screen and (min-width: 1200px) {.button-style", shadowSelector, " {width: 30%;}.left-div-form", shadowSelector, " {margin: 40px 0px 50px;}.w-max-content", shadowSelector, " {width: max-content;}}@media only screen and (min-width: 1440px) {.button-style", shadowSelector, " {width: 30%;}.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 9.5em !important;}.left-div-form", shadowSelector, " {margin: 40px 0px 50px;}ul.navbar-nav", shadowSelector, " li", shadowSelector, " {padding: 0em 2em;}.nav-icon", shadowSelector, " {font-size: 32px;}}@media screen and (max-width: 1680px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 8.4em !important;}}@media screen and (max-width: 1440px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 5.5em !important;}}@media screen and (max-width: 1366px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 4.5em !important;}}@media screen and (max-width: 1280px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 1em !important;}}@media screen and (max-width: 768px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0px 28px !important;}.help-links", shadowSelector, " {text-align: center;}.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, '::after {content: "|";padding: 5px;color: rgb(255, 255, 255);}.btn-row', shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 35px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 25px;}}@media screen and (min-width: 769px) {.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 45px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .language-link-div.edd-mr-bottom", shadowSelector, " {margin-bottom: 26px;}}@media only screen and (width: 768px) {.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, '::after {content: "";}}.message-header', shadowSelector, " {font-size: 28.8px;}.message-body", shadowSelector, " {line-height: 40px;letter-spacing: 0.3px;}.edd-input-error", shadowSelector, " {box-sizing: border-box;border: 2px solid var(--edd-danger-color) !important;}@media only screen and (width: 768px) {", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 18px !important;}}", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 20px !important;--lwc-heightInput: 60px !important;--slds-c-input-radius-border: 15px !important;--slds-c-input-color-border: #888888 !important;--lwc-colorBorderError: var(--edd-danger-color) !important;}", useActualHostSelector ? ":host .selectQuestion-combo" : hostSelector + " .selectQuestion-combo", shadowSelector, " {--slds-c-input-shadow: unset !important;}.icon-bgcolor", shadowSelector, " {background-color: rgb(218, 165, 32);}.iconspace", shadowSelector, " {padding-right: 5px;}.pt-30", shadowSelector, " {padding-top: 30px;}.ft-inherit", shadowSelector, " {font-size: inherit;line-height: inherit;letter-spacing: inherit;}h1", shadowSelector, " {font-size: 36px;line-height: 44px;letter-spacing: 0.3px;}.help-text", shadowSelector, ", .intro-text", shadowSelector, ", .help-text", shadowSelector, shadowSelector, " > , .intro-text", shadowSelector, shadowSelector, " > {font-size: 24px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ", .body-text", shadowSelector, ", .body-text", shadowSelector, shadowSelector, " > {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}button", shadowSelector, ", button", shadowSelector, " label", shadowSelector, " {font-size: 21px;line-height: 26px;letter-spacing: 0.7px;}.req-text", shadowSelector, ", .req-text", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}@media only screen and (max-width: 769px) {h1", shadowSelector, " {font-size: 32px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ", .help-text", shadowSelector, ", .intro-text", shadowSelector, ", .body-text", shadowSelector, ", .help-text", shadowSelector, shadowSelector, " > , .intro-text", shadowSelector, shadowSelector, " > , .body-text", shadowSelector, shadowSelector, " > {font-size: 20px;line-height: 30px;letter-spacing: 0.1px;}.edd-grp-btn-bottom", shadowSelector, " {margin-bottom: 1rem;}}.form-control-label", shadowSelector, " {line-height: 30px;}.text-danger", shadowSelector, " {color: rgb(210, 69, 50) !important;line-height: 24px;}.skip-link", shadowSelector, " {position: absolute;top: -2px;z-index: 9999;font-size: 15px;margin-left: 10px;background: rgb(255, 251, 251);border-bottom-right-radius: 5px;padding: 0px 8px;transform: translate(-50%, -100%);clip: unset;border-bottom-left-radius: 5px;left: 50% !important;}.skip-link:focus", shadowSelector, " {transform: translate(-50%, 0%);}.skip-link:hover", shadowSelector, " {color: var(--edd-default-font-color);text-decoration: underline !important;}h1:focus-visible", shadowSelector, " {outline: unset;}.main-content", shadowSelector, ' {min-height: unset;}[type="checkbox"]:not(:checked)', shadowSelector, ', [type="checkbox"]:checked', shadowSelector, ' {position: absolute;left: -9999px;}[type="checkbox"]:not(:checked)', shadowSelector, " + label", shadowSelector, ', [type="checkbox"]:checked', shadowSelector, " + label", shadowSelector, ' {display: inline-block;margin-left: 0.5rem;}[type="checkbox"]:not(:checked)', shadowSelector, " + label", shadowSelector, '::before, [type="checkbox"]:checked', shadowSelector, " + label", shadowSelector, '::before {content: "";position: absolute;left: 0px;top: 7px;width: 25px;height: 25px;border: 2px solid rgb(136, 136, 136);background: rgb(255, 255, 255);border-radius: 2px;box-shadow: rgba(0, 0, 0, 0.1) 0px 1px 3px inset;}[type="checkbox"]:not(:checked)', shadowSelector, " + label", shadowSelector, '::after, [type="checkbox"]:checked', shadowSelector, " + label", shadowSelector, '::after {content: "";position: absolute;top: 9px;left: 8px;font-size: 20px;line-height: 1.2;color: rgb(0, 112, 210);transition: 0.2s;font-weight: bold;height: 15px;width: 9px;border-bottom: 4px solid rgb(0, 112, 210);border-right: 4px solid rgb(0, 112, 210);transform: rotate(45deg) !important;}[type="checkbox"]:not(:checked)', shadowSelector, " + label", shadowSelector, '::after {opacity: 0;transform: scale(0);}[type="checkbox"]:checked', shadowSelector, " + label", shadowSelector, '::after {opacity: 1;transform: scale(1);}[type="checkbox"]:disabled:not(:checked)', shadowSelector, " + label", shadowSelector, '::before, [type="checkbox"]:disabled:checked', shadowSelector, " + label", shadowSelector, '::before {box-shadow: none;border-color: rgb(136, 136, 136);background-color: rgb(221, 221, 221);}[type="checkbox"]:disabled:checked', shadowSelector, " + label", shadowSelector, '::after {color: rgb(153, 153, 153);}[type="checkbox"]:disabled', shadowSelector, " + label", shadowSelector, " {color: rgb(170, 170, 170);}.noBottomMargin", shadowSelector, " {margin-bottom: 0px !important;}", shadowSelector, '{font-family: "Public Sans", sans-serif;font-size: 16px;line-height: 20px;}button.alert-link', shadowSelector, ' {font-size: 16px;letter-spacing: unset;line-height: unset;background-color: rgb(245, 245, 245);width: max-content;font-family: "Public Sans", sans-serif !important;}@media screen and (max-width: 768px) {.edd-alert', shadowSelector, " {padding: 1em;justify-content: space-between;}.mobile-alignment", shadowSelector, " {padding: 1em;}.mobile-alignment", shadowSelector, " {display: inline;}.alert-text", shadowSelector, " {display: flex;}.alert-buttons", shadowSelector, " {display: inline;}.alert-link", shadowSelector, " {float: right;}.mobile-close-button", shadowSelector, " {display: flex;flex-direction: column;align-items: flex-end;}.edd-alert", shadowSelector, " .container", shadowSelector, " {margin: 0px;padding: 0px;}}@media screen and (min-width: 768px) {.edd-alert", shadowSelector, " {padding: 1em 0em 1em 2em;}.alert-text", shadowSelector, " {width: 80%;display: flex;}.alert-buttons", shadowSelector, " {display: flex;position: relative;float: right;margin-bottom: 0px;height: fit-content;padding-left: 3em;}.alert-close", shadowSelector, " {margin-left: 2em;}.container", shadowSelector, " {padding-left: 0px;}}.alert-link", shadowSelector, " {border-radius: 5px;border-width: thin;}.alert-close", shadowSelector, ", .alert-close", shadowSelector, " span", shadowSelector, " {font-size: 20px;}.alert-success", shadowSelector, " {color: rgb(18, 51, 3);}.alert-success", shadowSelector, " {background-color: rgb(212, 237, 218);border: solid rgb(195, 230, 203);}.alert-success", shadowSelector, " hr", shadowSelector, " {border-top-color: rgb(177, 223, 187);}.alert-success", shadowSelector, " .alert-link", shadowSelector, " {color: rgb(11, 46, 19);}.alert-info", shadowSelector, " {color: rgb(4, 47, 69);}.alert-info", shadowSelector, " {background-color: rgb(209, 236, 241);border: solid rgb(190, 229, 235);}.alert-info", shadowSelector, " hr", shadowSelector, " {border-top-color: rgb(171, 221, 229);}.alert-info", shadowSelector, " .alert-link", shadowSelector, " {color: rgb(6, 44, 51);}.ca-gov-icon-close-mark:hover", shadowSelector, " {font-weight: bold;}.alert-warning", shadowSelector, " {color: rgb(50, 30, 0);}.alert-warning", shadowSelector, " {background-color: rgb(255, 243, 205);border: solid rgb(255, 243, 205);}.alert-warning", shadowSelector, " hr", shadowSelector, " {border-top-color: rgb(255, 243, 205);}.alert-warning", shadowSelector, " .alert-link", shadowSelector, " {color: rgb(83, 63, 3);}.alert-danger", shadowSelector, " {color: rgb(114, 28, 36);}.alert-danger", shadowSelector, " {background-color: rgb(248, 215, 218);border: solid rgb(245, 198, 203);}.alert-danger", shadowSelector, " hr", shadowSelector, " {border-top-color: rgb(241, 176, 183);}.alert-danger", shadowSelector, " .alert-link", shadowSelector, " {color: rgb(73, 18, 23);}.alert-severe", shadowSelector, " {color: rgb(0, 0, 0);}.alert-severe", shadowSelector, " {background-color: rgb(253, 184, 30);border: solid rgb(253, 184, 30);}.alert-severe", shadowSelector, " hr", shadowSelector, " {border-top-color: rgb(253, 184, 30);}.alert-severe", shadowSelector, " .alert-link", shadowSelector, " {color: rgb(73, 18, 23);}.borderalert", shadowSelector, " {border-bottom: 1px solid rgb(0, 0, 0);}a", shadowSelector, " {background-image: none;}@media screen and (min-width: 1440px) {.alert-buttons", shadowSelector, " {left: 7%;}}@media (max-width: 769px) {.container", shadowSelector, " {max-width: 769px;}}"].join("");
  }
  var alertBanner_default = [stylesheet4];

  // myedd-app/modules/c/appModal/appModal.css
  function stylesheet5(token, useActualHostSelector, useNativeDirPseudoclass) {
    var shadowSelector = token ? "[" + token + "]" : "";
    var hostSelector = token ? "[" + token + "-host]" : "";
    var suffixToken = token ? "-" + token : "";
    return [useActualHostSelector ? ":host {" : hostSelector + " {", "--edd-primary-color: #046B99;--edd-default-font-color: #333333;--edd-primary-font-color: #FFFFFF;--edd-default-font-size: 20px;--edd-default-font-family: 'Public Sans', sans-serif;--edd-danger-color: #D24532;--edd-input-focus-color: #9746FF;--edd-secondary-button-color: #555555;--edd-understated-color: #E1F2F7;--edd-success-color: #16872E;--edd-warning-color: #FDB81E;--edd-btn-default-border-color: #555555;--edd-hover-color: #B55E00;--edd-secondary-font-family: 'Bree Serif', sans-serif;--edd-default-letter-spacing: 0.3px;--edd-default-line-height: 30px;--edd-default-line-height-mobile: 30px;}", shadowSelector, "{font-family: var(--edd-default-font-family);font-size: var(--edd-default-font-size);color: var(--edd-default-font-color);line-height: var(--edd-default-line-height);letter-spacing: var(--edd-default-letter-spacing);}.container-fluid", shadowSelector, " {background-color: rgb(255, 255, 255);}.edd-form-information", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .edd-mr-bottom-header", shadowSelector, " {margin-bottom: 30px;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 45px;}.edd-mr-top-bottom", shadowSelector, " {margin-top: 30px !important;margin-bottom: 30px !important;}h1", shadowSelector, ", h2", shadowSelector, ", h3", shadowSelector, ", h4", shadowSelector, ", h5", shadowSelector, ", h6", shadowSelector, ", button", shadowSelector, ", button", shadowSelector, " label", shadowSelector, " {font-family: var(--edd-secondary-font-family);}button", shadowSelector, " label", shadowSelector, " {color: var(--edd-primary-font-color);font-weight: normal;}a", shadowSelector, " {color: var(--edd-primary-color);background-image: linear-gradient(to right, var(--edd-primary-color) 50%, transparent 50%);background-repeat: repeat-x;background-size: 2px 1px;background-position: center bottom 4%;background-origin: padding-box;text-decoration: none !important;}.form-select", shadowSelector, ' {background-image: url("/sfsites/c/resource/ca_icons/caret-down-solid.svg") !important;}.white-background', shadowSelector, " {background-color: rgb(255, 255, 255);}.white-text", shadowSelector, " {color: rgb(255, 255, 255);}.edd-required", shadowSelector, " {color: var(--edd-danger-color);font-weight: bold;font-size: 20px;line-height: unset;}.form-group", shadowSelector, " {margin-bottom: unset;}.left-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0px 0px 28px;}.center-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0px 0px 20px;}.edd-form", shadowSelector, " .edd-link-bottom", shadowSelector, " {padding: 0px 0px 35px;}.edd-body", shadowSelector, " {min-height: 600px;}.required-label", shadowSelector, " {color: var(--edd-danger-color) !important;font-weight: bold;}.slds-form-element__help", shadowSelector, ", .slds-form-element__helper", shadowSelector, ' {--bs-text-opacity: 1;color: rgba(var(--bs-danger-rgb), var(--bs-text-opacity)) !important;font-family: var(--edd-default-font-family) !important;font-size: var(--edd-default-font-size) !important;}input:not([type="checkbox"], [type="radio"])', shadowSelector, ", select", shadowSelector, " {height: 60px;border-radius: 15px;border: 1px solid rgb(136, 136, 136);margin-bottom: 8px;margin-top: 8px;}.form-control:focus", shadowSelector, ", .form-select:focus", shadowSelector, " {box-shadow: unset !important;}input:focus", shadowSelector, ", .edd-input:focus", shadowSelector, " {border: 2px solid rgb(151, 70, 255);outline: unset !important;}.edd-btn:focus", shadowSelector, " {}.edd-password-toggle", shadowSelector, " {float: right;font-size: 20px;cursor: pointer;display: flex;align-items: center;justify-content: unset;position: relative;width: 79px;color: rgb(0, 104, 146);line-height: 18px;}.ca-gov-icon-eye", shadowSelector, '::before {content: "\uE91F";color: rgb(0, 104, 146);font-size: 30px;line-height: 45px;}.ca-gov-icon-eye-slash', shadowSelector, " {color: rgb(0, 104, 146);font-size: 30px;}.card-default", shadowSelector, " {background-color: var(--edd-default-color);}.card-understated", shadowSelector, " {background-color: var(--edd-understated-color);}.card-error", shadowSelector, " {background-color: var(--edd-danger-color);color: white !important;}.card-success", shadowSelector, " {background-color: var(--edd-success-color);color: white !important;}.card-primary", shadowSelector, " {background-color: var(--edd-primary-color);color: white !important;}.card-warning", shadowSelector, " {background-color: var(--edd-warning-color);color: rgb(51, 51, 51) !important;}.card-understated2", shadowSelector, " {background-color: var(--edd-understated-color);}.card-style", shadowSelector, " {min-height: 2.625rem;font-size: 16px;padding-top: 0.5em;}.card-body", shadowSelector, " {font-size: 16px;}.card-default-border", shadowSelector, " {border-color: var(--edd-default-color);}.card-understated-border", shadowSelector, " {border-color: var(--edd-understated-color);}.card-error-border", shadowSelector, " {border-color: var(--edd-danger-color);}.card-success-border", shadowSelector, " {border-color: var(--edd-success-color);}.card-primary-border", shadowSelector, " {border-color: rgb(23, 162, 184);}.card-warning-border", shadowSelector, " {border-color: var(--edd-warning-color);}.card-understated2-border", shadowSelector, " {border-color: var(--edd-understated-color);}.padding-after-icon", shadowSelector, " {padding-right: 0.5rem;}.edd-btn", shadowSelector, " {border-radius: 15px;min-height: 60px;padding: 15px 22px;}.edd-btn", shadowSelector, ", .edd-btn-large", shadowSelector, " {width: 100%;font-size: 21px;}.btn:focus", shadowSelector, " {border-width: medium;border-style: none;border-color: currentcolor;border-image: none;}.edd-btn-primary", shadowSelector, " {color: var(--edd-primary-font-color);background-color: var(--edd-primary-color);border: 1px solid var(--edd-primary-color);}.edd-btn-primary:hover", shadowSelector, " {color: rgb(255, 255, 255);background-color: rgb(3, 83, 118);border: 1px solid rgb(3, 83, 118);}.edd-btn-secondary", shadowSelector, " {color: var(--edd-secondary-button-color);background-color: whitesmoke;border: 1px solid var(--edd-secondary-button-color);}.edd-btn-secondary:hover", shadowSelector, " {color: rgb(2, 55, 78);background-color: rgb(255, 255, 255);border: 1px solid rgb(0, 0, 0);}button", shadowSelector, " .edd-icon", shadowSelector, " {color: rgb(255, 255, 255);padding-right: 13px;font-size: 30px !important;}.valid", shadowSelector, ", .valid", shadowSelector, " i", shadowSelector, ", .valid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-success-color);}.invalid", shadowSelector, ", .invalid", shadowSelector, " i", shadowSelector, ", .invalid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-danger-color);}@media only screen and (min-width: 300px) {.left-div-form", shadowSelector, " {margin: 31px 0px 50px;}.bottom-footer", shadowSelector, " {text-align: center;}}@media only screen and (max-width: 400px) {.edd-btn", shadowSelector, " label", shadowSelector, " {word-break: break-word;}}@media only screen and (min-width: 768px) {.left-div-form", shadowSelector, " {margin: 42px 0px 50px;}.edd-btn", shadowSelector, " {min-width: 8.125rem;width: auto;}.edd-btn-large", shadowSelector, " {min-height: 44px;height: auto;min-width: 220px;width: auto;}.bottom-footer", shadowSelector, " {text-align: start;}.help-links", shadowSelector, " li", shadowSelector, " {padding-right: 30px;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-right: 1rem !important;margin-bottom: 0.5rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-left: 1rem !important;margin-bottom: 0.5rem !important;}}@media only screen and (min-width: 1200px) {.button-style", shadowSelector, " {width: 30%;}.left-div-form", shadowSelector, " {margin: 40px 0px 50px;}.w-max-content", shadowSelector, " {width: max-content;}}@media only screen and (min-width: 1440px) {.button-style", shadowSelector, " {width: 30%;}.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 9.5em !important;}.left-div-form", shadowSelector, " {margin: 40px 0px 50px;}ul.navbar-nav", shadowSelector, " li", shadowSelector, " {padding: 0em 2em;}.nav-icon", shadowSelector, " {font-size: 32px;}}@media screen and (max-width: 1680px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 8.4em !important;}}@media screen and (max-width: 1440px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 5.5em !important;}}@media screen and (max-width: 1366px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 4.5em !important;}}@media screen and (max-width: 1280px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 1em !important;}}@media screen and (max-width: 768px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0px 28px !important;}.help-links", shadowSelector, " {text-align: center;}.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, '::after {content: "|";padding: 5px;color: rgb(255, 255, 255);}.btn-row', shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 35px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 25px;}}@media screen and (min-width: 769px) {.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 45px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .language-link-div.edd-mr-bottom", shadowSelector, " {margin-bottom: 26px;}}@media only screen and (width: 768px) {.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, '::after {content: "";}}.message-header', shadowSelector, " {font-size: 28.8px;}.message-body", shadowSelector, " {line-height: 40px;letter-spacing: 0.3px;}.edd-input-error", shadowSelector, " {box-sizing: border-box;border: 2px solid var(--edd-danger-color) !important;}@media only screen and (width: 768px) {", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 18px !important;}}", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 20px !important;--lwc-heightInput: 60px !important;--slds-c-input-radius-border: 15px !important;--slds-c-input-color-border: #888888 !important;--lwc-colorBorderError: var(--edd-danger-color) !important;}", useActualHostSelector ? ":host .selectQuestion-combo" : hostSelector + " .selectQuestion-combo", shadowSelector, " {--slds-c-input-shadow: unset !important;}.icon-bgcolor", shadowSelector, " {background-color: rgb(218, 165, 32);}.iconspace", shadowSelector, " {padding-right: 5px;}.pt-30", shadowSelector, " {padding-top: 30px;}.ft-inherit", shadowSelector, " {font-size: inherit;line-height: inherit;letter-spacing: inherit;}h1", shadowSelector, " {font-size: 36px;line-height: 44px;letter-spacing: 0.3px;}.help-text", shadowSelector, ", .intro-text", shadowSelector, ", .help-text", shadowSelector, shadowSelector, " > , .intro-text", shadowSelector, shadowSelector, " > {font-size: 24px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ", .body-text", shadowSelector, ", .body-text", shadowSelector, shadowSelector, " > {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}button", shadowSelector, ", button", shadowSelector, " label", shadowSelector, " {font-size: 21px;line-height: 26px;letter-spacing: 0.7px;}.req-text", shadowSelector, ", .req-text", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}@media only screen and (max-width: 769px) {h1", shadowSelector, " {font-size: 32px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ", .help-text", shadowSelector, ", .intro-text", shadowSelector, ", .body-text", shadowSelector, ", .help-text", shadowSelector, shadowSelector, " > , .intro-text", shadowSelector, shadowSelector, " > , .body-text", shadowSelector, shadowSelector, " > {font-size: 20px;line-height: 30px;letter-spacing: 0.1px;}.edd-grp-btn-bottom", shadowSelector, " {margin-bottom: 1rem;}}.form-control-label", shadowSelector, " {line-height: 30px;}.text-danger", shadowSelector, " {color: rgb(210, 69, 50) !important;line-height: 24px;}.skip-link", shadowSelector, " {position: absolute;top: -2px;z-index: 9999;font-size: 15px;margin-left: 10px;background: rgb(255, 251, 251);border-bottom-right-radius: 5px;padding: 0px 8px;transform: translate(-50%, -100%);clip: unset;border-bottom-left-radius: 5px;left: 50% !important;}.skip-link:focus", shadowSelector, " {transform: translate(-50%, 0%);}.skip-link:hover", shadowSelector, " {color: var(--edd-default-font-color);text-decoration: underline !important;}h1:focus-visible", shadowSelector, " {outline: unset;}.main-content", shadowSelector, ' {min-height: unset;}[type="checkbox"]:not(:checked)', shadowSelector, ', [type="checkbox"]:checked', shadowSelector, ' {position: absolute;left: -9999px;}[type="checkbox"]:not(:checked)', shadowSelector, " + label", shadowSelector, ', [type="checkbox"]:checked', shadowSelector, " + label", shadowSelector, ' {display: inline-block;margin-left: 0.5rem;}[type="checkbox"]:not(:checked)', shadowSelector, " + label", shadowSelector, '::before, [type="checkbox"]:checked', shadowSelector, " + label", shadowSelector, '::before {content: "";position: absolute;left: 0px;top: 7px;width: 25px;height: 25px;border: 2px solid rgb(136, 136, 136);background: rgb(255, 255, 255);border-radius: 2px;box-shadow: rgba(0, 0, 0, 0.1) 0px 1px 3px inset;}[type="checkbox"]:not(:checked)', shadowSelector, " + label", shadowSelector, '::after, [type="checkbox"]:checked', shadowSelector, " + label", shadowSelector, '::after {content: "";position: absolute;top: 9px;left: 8px;font-size: 20px;line-height: 1.2;color: rgb(0, 112, 210);transition: 0.2s;font-weight: bold;height: 15px;width: 9px;border-bottom: 4px solid rgb(0, 112, 210);border-right: 4px solid rgb(0, 112, 210);transform: rotate(45deg) !important;}[type="checkbox"]:not(:checked)', shadowSelector, " + label", shadowSelector, '::after {opacity: 0;transform: scale(0);}[type="checkbox"]:checked', shadowSelector, " + label", shadowSelector, '::after {opacity: 1;transform: scale(1);}[type="checkbox"]:disabled:not(:checked)', shadowSelector, " + label", shadowSelector, '::before, [type="checkbox"]:disabled:checked', shadowSelector, " + label", shadowSelector, '::before {box-shadow: none;border-color: rgb(136, 136, 136);background-color: rgb(221, 221, 221);}[type="checkbox"]:disabled:checked', shadowSelector, " + label", shadowSelector, '::after {color: rgb(153, 153, 153);}[type="checkbox"]:disabled', shadowSelector, " + label", shadowSelector, " {color: rgb(170, 170, 170);}.noBottomMargin", shadowSelector, " {margin-bottom: 0px !important;}.custom-margin-top-right", shadowSelector, " {margin-top: 3.3rem;margin-right: 1rem;}.text-style", shadowSelector, " {font-size: 24px;font-weight: 400;}.header-size", shadowSelector, " {font-size: 24px !important;}h2", shadowSelector, ' {font-family: "Public Sans" !important;font-weight: bolder !important;font-size: 24px !important;line-height: 30px !important;letter-spacing: 0.3px !important;}p', shadowSelector, ' {font-family: "Public Sans" !important;font-size: 20px !important;line-height: 30px !important;letter-spacing: 0.3px !important;}@media only screen and (min-width: 275px) and (max-width: 400px) {h2', shadowSelector, ' {font-family: "Public Sans" !important;font-weight: bolder !important;font-size: 22px !important;line-height: 28px !important;letter-spacing: 0.3px !important;}}@media only screen and (max-width: 768px) {h2', shadowSelector, ' {text-align: left;padding-right: 30px;font-family: "Public Sans" !important;font-weight: bolder !important;font-size: 22px !important;line-height: 28px !important;letter-spacing: 0.3px !important;}p', shadowSelector, ' {font-family: "Public Sans" !important;font-size: 20px !important;line-height: 30px !important;letter-spacing: 0.1px !important;}.header-size', shadowSelector, " {font-size: 22px !important;}}@media only screen and (width: 768px) {h2", shadowSelector, " {margin-left: 0px !important;}}@media only screen and (min-width: 768px) {}.icon-style", shadowSelector, " {--sds-c-icon-color-foreground-default: #333333;}@media (min-width: 48em) {.slds-modal_small", shadowSelector, " .slds-modal__container", shadowSelector, " {width: 60%;max-width: 42.0625rem;min-width: 40rem;}}@media only screen and (max-width: 768px) {.slds-modal-container-margin", shadowSelector, " {margin: 0px 28px;}}.slds-left-alignment", shadowSelector, " {text-align: left;margin-right: 1rem;}"].join("");
  }
  var appModal_default = [stylesheet5];

  // myedd-app/modules/c/appModal/appModal.html
  var $fragment1 = parseFragment`<button class="slds-button slds-modal__close${0}"${2}><span class="slds-assistive-text${0}"${2}>Close</span></button>`;
  var $fragment2 = parseFragment`<h2${"a0:id"} tabindex="-1"${3}>${"t1"}</h2>`;
  var $fragment3 = parseFragment`<div class="slds-backdrop slds-backdrop_open${0}"${2}></div>`;
  var stc02 = {
    classMap: {
      "slds-is-absolute": true
    },
    key: 0
  };
  var stc1 = {
    classMap: {
      "slds-modal-container-margin": true,
      "slds-modal__container": true,
      "slds-clearfix": true
    },
    key: 2
  };
  var stc2 = {
    "icon-style": true
  };
  var stc3 = {
    attrs: {
      "name": "content"
    },
    key: 9
  };
  var stc4 = [];
  var stc5 = {
    classMap: {
      "slds-modal__footer": true
    },
    attrs: {
      "data-id": "footer"
    },
    key: 10
  };
  var stc6 = {
    attrs: {
      "name": "footer"
    },
    key: 11
  };
  function tmpl2($api, $cmp, $slotset, $ctx) {
    const { ncls: api_normalize_class_name, gid: api_scoped_id, b: api_bind, sp: api_static_part, st: api_static_fragment, d: api_dynamic_text, h: api_element, s: api_slot } = $api;
    const { _m0, _m1 } = $ctx;
    return [$cmp.showModal ? api_element("div", stc02, [api_element("section", {
      className: api_normalize_class_name($cmp.wrapperStyle),
      attrs: {
        "role": "dialog",
        "tabindex": "-1",
        "aria-modal": "true",
        "aria-labelledby": api_scoped_id("modalHeader"),
        "aria-describedby": api_scoped_id("modalBody"),
        "data-id": "modalWrapper"
      },
      key: 1
    }, [api_element("div", stc1, [api_element("header", {
      className: api_normalize_class_name($cmp.headerStyle),
      key: 3
    }, [!$cmp.isCloseButtonHidden ? api_static_fragment($fragment1, 5, [api_static_part(0, {
      on: _m1 || ($ctx._m1 = {
        "click": api_bind($cmp.close)
      })
    }, null)]) : null, api_static_fragment($fragment2, 7, [api_static_part(0, {
      attrs: {
        "id": api_scoped_id("modalHeader")
      }
    }, null), api_static_part(1, null, api_dynamic_text($cmp.headerName))])]), api_element("div", {
      classMap: stc2,
      attrs: {
        "data-id": "content",
        "id": api_scoped_id("modalBody"),
        "tabindex": "-1"
      },
      key: 8
    }, [api_slot("content", stc3, stc4, $slotset)]), api_element("footer", stc5, [api_slot("footer", stc6, stc4, $slotset)])])])]) : null, $cmp.showModal ? !$cmp.shouldHideBackdrop ? api_static_fragment($fragment3, 13) : null : null];
  }
  var appModal_default2 = registerTemplate(tmpl2);
  tmpl2.slots = ["content", "footer"];
  tmpl2.stylesheets = [];
  tmpl2.stylesheetToken = "lwc-1hmq8uhhhg4";
  if (appModal_default) {
    tmpl2.stylesheets.push.apply(tmpl2.stylesheets, appModal_default);
  }
  if (empty_scoped_default) {
    tmpl2.stylesheets.push.apply(tmpl2.stylesheets, empty_scoped_default);
  }
  freezeTemplate(tmpl2);

  // myedd-app/modules/c/appModal/appModal.js
  var AppModal = class extends LightningElement {
    constructor(...args) {
      super(...args);
      this.headerName = void 0;
      this.isCloseButtonHidden = false;
      this.shouldHideBackdrop = false;
      this.showModal = false;
      this.wrapperStyle = "slds-modal slds-fade-in-open";
      this.headerStyle = "slds-modal__header";
    }
    open() {
      this.showModal = true;
    }
    close() {
      this.showModal = false;
    }
    /*LWC compiler v9.7.1*/
  };
  registerDecorators(AppModal, {
    publicProps: {
      headerName: {
        config: 0
      },
      isCloseButtonHidden: {
        config: 0
      },
      shouldHideBackdrop: {
        config: 0
      }
    },
    publicMethods: ["open", "close"],
    fields: ["showModal", "wrapperStyle", "headerStyle"]
  });
  var __lwc_component_class_internal2 = registerComponent(AppModal, {
    tmpl: appModal_default2,
    sel: "c-app-modal",
    apiVersion: 66
  });
  var appModal_default3 = __lwc_component_class_internal2;

  // myedd-app/modules/c/alertBanner/alertBanner.html
  var $fragment12 = parseFragment`<div class="d-flex container justify-content-between${0}"${2}><div class="alert-text${0}"${2}></div></div>`;
  var stc03 = {
    attrs: {
      "data-id": "childModal"
    },
    key: 2
  };
  function tmpl3($api, $cmp, $slotset, $ctx) {
    const { st: api_static_fragment, c: api_custom_element } = $api;
    return [$cmp.showBanner ? api_static_fragment($fragment12, 1) : null, api_custom_element("c-app-modal", appModal_default3, stc03)];
  }
  var alertBanner_default2 = registerTemplate(tmpl3);
  tmpl3.stylesheets = [];
  tmpl3.stylesheetToken = "lwc-g36hc29819";
  if (alertBanner_default) {
    tmpl3.stylesheets.push.apply(tmpl3.stylesheets, alertBanner_default);
  }
  if (empty_scoped_default) {
    tmpl3.stylesheets.push.apply(tmpl3.stylesheets, empty_scoped_default);
  }
  freezeTemplate(tmpl3);

  // myedd-app/modules/c/alertBanner/alertBanner.js
  var AlertBanner = class extends LightningElement {
    constructor(...args) {
      super(...args);
      this.showBanner = false;
    }
    /*LWC compiler v9.7.1*/
  };
  registerDecorators(AlertBanner, {
    fields: ["showBanner"]
  });
  var __lwc_component_class_internal3 = registerComponent(AlertBanner, {
    tmpl: alertBanner_default2,
    sel: "c-alert-banner",
    apiVersion: 66
  });
  var alertBanner_default3 = __lwc_component_class_internal3;

  // myedd-app/modules/c/utilityHeader/utilityHeader.css
  function stylesheet6(token, useActualHostSelector, useNativeDirPseudoclass) {
    var shadowSelector = token ? "[" + token + "]" : "";
    var hostSelector = token ? "[" + token + "-host]" : "";
    var suffixToken = token ? "-" + token : "";
    return "@media only screen and (max-width: 768px) {.header-cagov-logo" + shadowSelector + " a" + shadowSelector + " {padding-left: 7%;}.group" + shadowSelector + " {padding-left: 28px;padding-right: 28px;}}@media only screen and (min-width: 278px) {.col-sm-6" + shadowSelector + " {flex: 0 0 auto;width: 50%;}}.dropdown-menu" + shadowSelector + " {overflow: hidden;margin-top: 4px;right: 0px;padding: 0px;width: 100%;border-radius: 0px 0px 15px 15px;border-width: 0px 1px 1px;border-style: solid;border-color: rgb(221, 219, 218);background: linear-gradient(0deg, rgb(255, 255, 255), rgb(255, 255, 255)), linear-gradient(0deg, rgb(221, 219, 218), rgb(221, 219, 218));}@media only screen and (min-width: 769px) {.dropdown-menu" + shadowSelector + " {width: 347px;margin-right: -15px;}}.dropdown-menu" + shadowSelector + " li" + shadowSelector + " {padding-right: 0px;padding-left: 0px;}.utility-header" + shadowSelector + " .ca-gov-icon-globe" + shadowSelector + " {vertical-align: 0px;}.utility-header" + shadowSelector + " .ca-gov-icon-caret-down" + shadowSelector + " {font-size: 23px;}.dropdown-toggle" + shadowSelector + ' {font-family: "Source Sans Pro", sans-serif;}.dropdown-toggle' + shadowSelector + "::after {display: none;}.dropdown-item" + shadowSelector + " {padding: 22px 29px;color: rgb(51, 51, 51);font-size: 20px;line-height: 16px;letter-spacing: 0.3px;}.dropdown-item:hover" + shadowSelector + " {background-color: rgb(30, 144, 255);color: rgb(255, 255, 255);}.logo-height" + shadowSelector + " {height: 25px !important;}@media only screen and (max-width: 769px) {.dropdown" + shadowSelector + " {position: initial;}.dropdown-menu" + shadowSelector + " {border-radius: unset;min-width: unset;width: 100%;}.dropdown-item" + shadowSelector + " {padding: 20px 19px;line-height: 20px;white-space: normal;}}.selected-language" + shadowSelector + " {background-color: rgb(240, 240, 244);}.dropdown-menu" + shadowSelector + " li" + shadowSelector + " {display: block;}.utility-header" + shadowSelector + " a:focus" + shadowSelector + " {color: unset;}.utility-header" + shadowSelector + " a:hover" + shadowSelector + " {color: white;}a" + shadowSelector + " {transition: unset;}";
  }
  var utilityHeader_default = [stylesheet6];

  // myedd-app/modules/c/utilityHeader/utilityHeader.html
  var $fragment13 = parseFragment`<div class="col-lg-7 col-md-10 col-sm-6 social-media-links${0}"${2}><div class="header-cagov-logo${0}"${2}><a href="javascript:void(0)"${3}><span class="sr-only${0}"${2}>CA.gov</span><img${"a5:src"} class="pos-rel logo-height${0}" alt aria-hidden="true"${2}></a></div></div>`;
  var $fragment22 = parseFragment`<a${"a0:aria-label"} tabindex="0" name="custom" class="dropdown-toggle body-text${0}" data-bs-toggle="dropdown" aria-expanded="false"${2}><i class="ca-gov-icon-globe${0}"${2}></i>${"t2"}<i class="ca-gov-icon-caret-down${0}"${2}></i></a>`;
  var $fragment32 = parseFragment`<li${3}><a data-id="myFocussedLink" href="javascript:;" tabindex="0" class="dropdown-item${0}"${"a1:data-code"}${"a1:data-label"}${2}>${"t2"}</a></li>`;
  var stc04 = {
    classMap: {
      "utility-header": true
    },
    key: 0
  };
  var stc12 = {
    classMap: {
      "container": true
    },
    key: 1
  };
  var stc22 = {
    classMap: {
      "row": true
    },
    key: 2
  };
  var stc32 = {
    classMap: {
      "group": true,
      "flex-row": true,
      "align-items-center": true
    },
    key: 3
  };
  var stc42 = {
    classMap: {
      "col-lg-5": true,
      "col-md-2": true,
      "col-sm-6": true,
      "text-right": true
    },
    key: 6
  };
  var stc52 = {
    classMap: {
      "dropdown": true
    },
    key: 7
  };
  var stc62 = {
    classMap: {
      "dropdown-menu": true
    },
    attrs: {
      "aria-setsize": "-1"
    },
    key: 10
  };
  function tmpl4($api, $cmp, $slotset, $ctx) {
    const { sp: api_static_part, st: api_static_fragment, b: api_bind, d: api_dynamic_text, k: api_key, i: api_iterator, h: api_element } = $api;
    const { _m0, _m1, _m2 } = $ctx;
    return [api_element("div", stc04, [api_element("div", stc12, [api_element("div", stc22, [api_element("div", stc32, [api_static_fragment($fragment13, 5, [api_static_part(5, {
      attrs: {
        "src": $cmp.caGovLogoGold
      }
    }, null)]), api_element("div", stc42, [$cmp.hasLanguageOptions ? api_element("div", stc52, [api_static_fragment($fragment22, 9, [api_static_part(0, {
      on: _m1 || ($ctx._m1 = {
        "click": api_bind($cmp.toggleDropdown)
      }),
      attrs: {
        "aria-label": $cmp.languageAriaLabel
      }
    }, null), api_static_part(2, null, " " + api_dynamic_text($cmp.displayLanguage) + " ")]), api_element("ul", stc62, api_iterator($cmp.languageOptions, function(o) {
      return api_static_fragment($fragment32, api_key(12, o.value), [api_static_part(1, {
        on: _m2 || ($ctx._m2 = {
          "click": api_bind($cmp.handleClick)
        }),
        attrs: {
          "data-code": o.value,
          "data-label": o.label
        }
      }, null), api_static_part(2, null, api_dynamic_text(o.label))]);
    }))]) : null])])])])])];
  }
  var utilityHeader_default2 = registerTemplate(tmpl4);
  tmpl4.stylesheets = [];
  tmpl4.stylesheetToken = "lwc-46c8tca4vg9";
  if (utilityHeader_default) {
    tmpl4.stylesheets.push.apply(tmpl4.stylesheets, utilityHeader_default);
  }
  if (empty_scoped_default) {
    tmpl4.stylesheets.push.apply(tmpl4.stylesheets, empty_scoped_default);
  }
  freezeTemplate(tmpl4);

  // myedd-app/modules/c/utilityHeader/utilityHeader.js
  var LANGS = [{
    value: "en_US",
    label: "English"
  }, {
    value: "hy",
    label: "\u0540\u0561\u0575\u0565\u0580\u0565\u0576 (Armenian)"
  }, {
    value: "zh_CN",
    label: "\u7B80\u4F53\u4E2D\u6587 (Chinese, Simplified)"
  }, {
    value: "zh_TW",
    label: "\u7E41\u9AD4\u4E2D\u6587 (Chinese, Traditional)"
  }, {
    value: "ko",
    label: "\uD55C\uAD6D\uC5B4 (Korean)"
  }, {
    value: "es",
    label: "Espa\xF1ol (Spanish)"
  }, {
    value: "tl",
    label: "Tagalog"
  }, {
    value: "vi",
    label: "Ti\u1EBFng Vi\u1EC7t (Vietnamese)"
  }];
  var UtilityHeader = class extends LightningElement {
    constructor(...args) {
      super(...args);
      this.caGovLogoGold = "/myedd/static/img/cagov.svg";
      this.displayLanguage = "English";
      this.languageAriaLabel = "Select Language. English selected.";
      this.hasLanguageOptions = true;
      this.languageOptions = LANGS;
      this.showModalPopup = false;
    }
    handleClick(e) {
      e.preventDefault();
      const label = e.currentTarget.getAttribute("data-label");
      if (label) this.displayLanguage = label.split(" (")[0];
      const menu = this.template.querySelector(".dropdown-menu");
      if (menu) menu.classList.remove("show");
    }
    toggleDropdown(e) {
      e.preventDefault();
      const menu = this.template.querySelector(".dropdown-menu");
      if (menu) menu.classList.toggle("show");
    }
    /*LWC compiler v9.7.1*/
  };
  registerDecorators(UtilityHeader, {
    fields: ["caGovLogoGold", "displayLanguage", "languageAriaLabel", "hasLanguageOptions", "languageOptions", "showModalPopup"]
  });
  var __lwc_component_class_internal4 = registerComponent(UtilityHeader, {
    tmpl: utilityHeader_default2,
    sel: "c-utility-header",
    apiVersion: 66
  });
  var utilityHeader_default3 = __lwc_component_class_internal4;

  // myedd-app/modules/c/navigation/navigation.css
  function stylesheet7(token, useActualHostSelector, useNativeDirPseudoclass) {
    var shadowSelector = token ? "[" + token + "]" : "";
    var hostSelector = token ? "[" + token + "-host]" : "";
    var suffixToken = token ? "-" + token : "";
    return [useActualHostSelector ? ":host {" : hostSelector + " {", "--edd-primary-color: #046B99;--edd-default-font-color: #333333;--edd-primary-font-color: #FFFFFF;--edd-default-font-size: 20px;--edd-default-font-family: 'Public Sans', sans-serif;--edd-danger-color: #D24532;--edd-input-focus-color: #9746FF;--edd-secondary-button-color: #555555;--edd-understated-color: #E1F2F7;--edd-success-color: #16872E;--edd-warning-color: #FDB81E;--edd-btn-default-border-color: #555555;--edd-hover-color: #B55E00;--edd-secondary-font-family: 'Bree Serif', sans-serif;--edd-default-letter-spacing: 0.3px;--edd-default-line-height: 30px;--edd-default-line-height-mobile: 30px;}", shadowSelector, "{font-family: var(--edd-default-font-family);font-size: var(--edd-default-font-size);color: var(--edd-default-font-color);line-height: var(--edd-default-line-height);letter-spacing: var(--edd-default-letter-spacing);}.container-fluid", shadowSelector, " {background-color: rgb(255, 255, 255);}.edd-form-information", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .edd-mr-bottom-header", shadowSelector, " {margin-bottom: 30px;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 45px;}.edd-mr-top-bottom", shadowSelector, " {margin-top: 30px !important;margin-bottom: 30px !important;}h1", shadowSelector, ", h2", shadowSelector, ", h3", shadowSelector, ", h4", shadowSelector, ", h5", shadowSelector, ", h6", shadowSelector, ", button", shadowSelector, ", button", shadowSelector, " label", shadowSelector, " {font-family: var(--edd-secondary-font-family);}button", shadowSelector, " label", shadowSelector, " {color: var(--edd-primary-font-color);font-weight: normal;}a", shadowSelector, " {color: var(--edd-primary-color);background-image: linear-gradient(to right, var(--edd-primary-color) 50%, transparent 50%);background-repeat: repeat-x;background-size: 2px 1px;background-position: center bottom 4%;background-origin: padding-box;text-decoration: none !important;}.form-select", shadowSelector, ' {background-image: url("/sfsites/c/resource/ca_icons/caret-down-solid.svg") !important;}.white-background', shadowSelector, " {background-color: rgb(255, 255, 255);}.white-text", shadowSelector, " {color: rgb(255, 255, 255);}.edd-required", shadowSelector, " {color: var(--edd-danger-color);font-weight: bold;font-size: 20px;line-height: unset;}.form-group", shadowSelector, " {margin-bottom: unset;}.left-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0px 0px 28px;}.center-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0px 0px 20px;}.edd-form", shadowSelector, " .edd-link-bottom", shadowSelector, " {padding: 0px 0px 35px;}.edd-body", shadowSelector, " {min-height: 600px;}.required-label", shadowSelector, " {color: var(--edd-danger-color) !important;font-weight: bold;}.slds-form-element__help", shadowSelector, ", .slds-form-element__helper", shadowSelector, ' {--bs-text-opacity: 1;color: rgba(var(--bs-danger-rgb), var(--bs-text-opacity)) !important;font-family: var(--edd-default-font-family) !important;font-size: var(--edd-default-font-size) !important;}input:not([type="checkbox"], [type="radio"])', shadowSelector, ", select", shadowSelector, " {height: 60px;border-radius: 15px;border: 1px solid rgb(136, 136, 136);margin-bottom: 8px;margin-top: 8px;}.form-control:focus", shadowSelector, ", .form-select:focus", shadowSelector, " {box-shadow: unset !important;}input:focus", shadowSelector, ", .edd-input:focus", shadowSelector, " {border: 2px solid rgb(151, 70, 255);outline: unset !important;}.edd-btn:focus", shadowSelector, " {}.edd-password-toggle", shadowSelector, " {float: right;font-size: 20px;cursor: pointer;display: flex;align-items: center;justify-content: unset;position: relative;width: 79px;color: rgb(0, 104, 146);line-height: 18px;}.ca-gov-icon-eye", shadowSelector, '::before {content: "\uE91F";color: rgb(0, 104, 146);font-size: 30px;line-height: 45px;}.ca-gov-icon-eye-slash', shadowSelector, " {color: rgb(0, 104, 146);font-size: 30px;}.card-default", shadowSelector, " {background-color: var(--edd-default-color);}.card-understated", shadowSelector, " {background-color: var(--edd-understated-color);}.card-error", shadowSelector, " {background-color: var(--edd-danger-color);color: white !important;}.card-success", shadowSelector, " {background-color: var(--edd-success-color);color: white !important;}.card-primary", shadowSelector, " {background-color: var(--edd-primary-color);color: white !important;}.card-warning", shadowSelector, " {background-color: var(--edd-warning-color);color: rgb(51, 51, 51) !important;}.card-understated2", shadowSelector, " {background-color: var(--edd-understated-color);}.card-style", shadowSelector, " {min-height: 2.625rem;font-size: 16px;padding-top: 0.5em;}.card-body", shadowSelector, " {font-size: 16px;}.card-default-border", shadowSelector, " {border-color: var(--edd-default-color);}.card-understated-border", shadowSelector, " {border-color: var(--edd-understated-color);}.card-error-border", shadowSelector, " {border-color: var(--edd-danger-color);}.card-success-border", shadowSelector, " {border-color: var(--edd-success-color);}.card-primary-border", shadowSelector, " {border-color: rgb(23, 162, 184);}.card-warning-border", shadowSelector, " {border-color: var(--edd-warning-color);}.card-understated2-border", shadowSelector, " {border-color: var(--edd-understated-color);}.padding-after-icon", shadowSelector, " {padding-right: 0.5rem;}.edd-btn", shadowSelector, " {border-radius: 15px;min-height: 60px;padding: 15px 22px;}.edd-btn", shadowSelector, ", .edd-btn-large", shadowSelector, " {width: 100%;font-size: 21px;}.btn:focus", shadowSelector, " {border-width: medium;border-style: none;border-color: currentcolor;border-image: none;}.edd-btn-primary", shadowSelector, " {color: var(--edd-primary-font-color);background-color: var(--edd-primary-color);border: 1px solid var(--edd-primary-color);}.edd-btn-primary:hover", shadowSelector, " {color: rgb(255, 255, 255);background-color: rgb(3, 83, 118);border: 1px solid rgb(3, 83, 118);}.edd-btn-secondary", shadowSelector, " {color: var(--edd-secondary-button-color);background-color: whitesmoke;border: 1px solid var(--edd-secondary-button-color);}.edd-btn-secondary:hover", shadowSelector, " {color: rgb(2, 55, 78);background-color: rgb(255, 255, 255);border: 1px solid rgb(0, 0, 0);}button", shadowSelector, " .edd-icon", shadowSelector, " {color: rgb(255, 255, 255);padding-right: 13px;font-size: 30px !important;}.valid", shadowSelector, ", .valid", shadowSelector, " i", shadowSelector, ", .valid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-success-color);}.invalid", shadowSelector, ", .invalid", shadowSelector, " i", shadowSelector, ", .invalid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-danger-color);}@media only screen and (min-width: 300px) {.left-div-form", shadowSelector, " {margin: 31px 0px 50px;}.bottom-footer", shadowSelector, " {text-align: center;}}@media only screen and (max-width: 400px) {.edd-btn", shadowSelector, " label", shadowSelector, " {word-break: break-word;}}@media only screen and (min-width: 768px) {.left-div-form", shadowSelector, " {margin: 42px 0px 50px;}.edd-btn", shadowSelector, " {min-width: 8.125rem;width: auto;}.edd-btn-large", shadowSelector, " {min-height: 44px;height: auto;min-width: 220px;width: auto;}.bottom-footer", shadowSelector, " {text-align: start;}.help-links", shadowSelector, " li", shadowSelector, " {padding-right: 30px;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-right: 1rem !important;margin-bottom: 0.5rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-left: 1rem !important;margin-bottom: 0.5rem !important;}}@media only screen and (min-width: 1200px) {.button-style", shadowSelector, " {width: 30%;}.left-div-form", shadowSelector, " {margin: 40px 0px 50px;}.w-max-content", shadowSelector, " {width: max-content;}}@media only screen and (min-width: 1440px) {.button-style", shadowSelector, " {width: 30%;}.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 9.5em !important;}.left-div-form", shadowSelector, " {margin: 40px 0px 50px;}ul.navbar-nav", shadowSelector, " li", shadowSelector, " {padding: 0em 2em;}.nav-icon", shadowSelector, " {font-size: 32px;}}@media screen and (max-width: 1680px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 8.4em !important;}}@media screen and (max-width: 1440px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 5.5em !important;}}@media screen and (max-width: 1366px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 4.5em !important;}}@media screen and (max-width: 1280px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 1em !important;}}@media screen and (max-width: 768px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0px 28px !important;}.help-links", shadowSelector, " {text-align: center;}.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, '::after {content: "|";padding: 5px;color: rgb(255, 255, 255);}.btn-row', shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 35px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 25px;}}@media screen and (min-width: 769px) {.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 45px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .language-link-div.edd-mr-bottom", shadowSelector, " {margin-bottom: 26px;}}@media only screen and (width: 768px) {.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, '::after {content: "";}}.message-header', shadowSelector, " {font-size: 28.8px;}.message-body", shadowSelector, " {line-height: 40px;letter-spacing: 0.3px;}.edd-input-error", shadowSelector, " {box-sizing: border-box;border: 2px solid var(--edd-danger-color) !important;}@media only screen and (width: 768px) {", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 18px !important;}}", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 20px !important;--lwc-heightInput: 60px !important;--slds-c-input-radius-border: 15px !important;--slds-c-input-color-border: #888888 !important;--lwc-colorBorderError: var(--edd-danger-color) !important;}", useActualHostSelector ? ":host .selectQuestion-combo" : hostSelector + " .selectQuestion-combo", shadowSelector, " {--slds-c-input-shadow: unset !important;}.icon-bgcolor", shadowSelector, " {background-color: rgb(218, 165, 32);}.iconspace", shadowSelector, " {padding-right: 5px;}.pt-30", shadowSelector, " {padding-top: 30px;}.ft-inherit", shadowSelector, " {font-size: inherit;line-height: inherit;letter-spacing: inherit;}h1", shadowSelector, " {font-size: 36px;line-height: 44px;letter-spacing: 0.3px;}.help-text", shadowSelector, ", .intro-text", shadowSelector, ", .help-text", shadowSelector, shadowSelector, " > , .intro-text", shadowSelector, shadowSelector, " > {font-size: 24px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ", .body-text", shadowSelector, ", .body-text", shadowSelector, shadowSelector, " > {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}button", shadowSelector, ", button", shadowSelector, " label", shadowSelector, " {font-size: 21px;line-height: 26px;letter-spacing: 0.7px;}.req-text", shadowSelector, ", .req-text", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}@media only screen and (max-width: 769px) {h1", shadowSelector, " {font-size: 32px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ", .help-text", shadowSelector, ", .intro-text", shadowSelector, ", .body-text", shadowSelector, ", .help-text", shadowSelector, shadowSelector, " > , .intro-text", shadowSelector, shadowSelector, " > , .body-text", shadowSelector, shadowSelector, " > {font-size: 20px;line-height: 30px;letter-spacing: 0.1px;}.edd-grp-btn-bottom", shadowSelector, " {margin-bottom: 1rem;}}.form-control-label", shadowSelector, " {line-height: 30px;}.text-danger", shadowSelector, " {color: rgb(210, 69, 50) !important;line-height: 24px;}.skip-link", shadowSelector, " {position: absolute;top: -2px;z-index: 9999;font-size: 15px;margin-left: 10px;background: rgb(255, 251, 251);border-bottom-right-radius: 5px;padding: 0px 8px;transform: translate(-50%, -100%);clip: unset;border-bottom-left-radius: 5px;left: 50% !important;}.skip-link:focus", shadowSelector, " {transform: translate(-50%, 0%);}.skip-link:hover", shadowSelector, " {color: var(--edd-default-font-color);text-decoration: underline !important;}h1:focus-visible", shadowSelector, " {outline: unset;}.main-content", shadowSelector, ' {min-height: unset;}[type="checkbox"]:not(:checked)', shadowSelector, ', [type="checkbox"]:checked', shadowSelector, ' {position: absolute;left: -9999px;}[type="checkbox"]:not(:checked)', shadowSelector, " + label", shadowSelector, ', [type="checkbox"]:checked', shadowSelector, " + label", shadowSelector, ' {display: inline-block;margin-left: 0.5rem;}[type="checkbox"]:not(:checked)', shadowSelector, " + label", shadowSelector, '::before, [type="checkbox"]:checked', shadowSelector, " + label", shadowSelector, '::before {content: "";position: absolute;left: 0px;top: 7px;width: 25px;height: 25px;border: 2px solid rgb(136, 136, 136);background: rgb(255, 255, 255);border-radius: 2px;box-shadow: rgba(0, 0, 0, 0.1) 0px 1px 3px inset;}[type="checkbox"]:not(:checked)', shadowSelector, " + label", shadowSelector, '::after, [type="checkbox"]:checked', shadowSelector, " + label", shadowSelector, '::after {content: "";position: absolute;top: 9px;left: 8px;font-size: 20px;line-height: 1.2;color: rgb(0, 112, 210);transition: 0.2s;font-weight: bold;height: 15px;width: 9px;border-bottom: 4px solid rgb(0, 112, 210);border-right: 4px solid rgb(0, 112, 210);transform: rotate(45deg) !important;}[type="checkbox"]:not(:checked)', shadowSelector, " + label", shadowSelector, '::after {opacity: 0;transform: scale(0);}[type="checkbox"]:checked', shadowSelector, " + label", shadowSelector, '::after {opacity: 1;transform: scale(1);}[type="checkbox"]:disabled:not(:checked)', shadowSelector, " + label", shadowSelector, '::before, [type="checkbox"]:disabled:checked', shadowSelector, " + label", shadowSelector, '::before {box-shadow: none;border-color: rgb(136, 136, 136);background-color: rgb(221, 221, 221);}[type="checkbox"]:disabled:checked', shadowSelector, " + label", shadowSelector, '::after {color: rgb(153, 153, 153);}[type="checkbox"]:disabled', shadowSelector, " + label", shadowSelector, " {color: rgb(170, 170, 170);}.noBottomMargin", shadowSelector, " {margin-bottom: 0px !important;}", shadowSelector, '{font-family: "Source Sans Pro", sans-serif;font-size: 16px;}.navbar-light', shadowSelector, " .navbar-nav", shadowSelector, " .nav-link", shadowSelector, " {color: rgb(51, 51, 51);}.navbar", shadowSelector, " {background-color: rgb(255, 255, 255) !important;}.navbar-light", shadowSelector, " .navbar-toggler", shadowSelector, " {border: unset;}.gold-bar", shadowSelector, " {border-bottom: 5px solid rgb(253, 184, 30);}.nav-link:hover", shadowSelector, " .nav-icon", shadowSelector, " {color: var(--edd-hover-color);}.nav-icon", shadowSelector, " {color: var(--edd-primary-color);}.navbar-light", shadowSelector, " .navbar-toggler-icon", shadowSelector, " {background-image: unset;transform: rotate(0deg);transition: 0.5s ease-in-out;}.navbar-light", shadowSelector, " .navbar-toggler-icon.open", shadowSelector, ' {background-image: url("/sfsites/c/resource/ca_images/hamburger_svg.svg");width: 35.17px;height: 35px;}.navbar-light', shadowSelector, " .navbar-toggler-icon.close", shadowSelector, ' {background-image: url("/sfsites/c/resource/ca_images/hamburger_close.svg");}.nav-link', shadowSelector, " {text-decoration: none;}.navbar-collapse", shadowSelector, " {flex-direction: row-reverse;transition: max-height 0.5s ease-in-out;overflow: auto;}.nav-item:hover", shadowSelector, ", .nav-item:focus", shadowSelector, " {background: unset;}.nav-link:hover", shadowSelector, ", .nav-item:hover", shadowSelector, ", .nav-icon:hover", shadowSelector, " {color: var(--edd-hover-color) !important;}.nav-icon", shadowSelector, " {font-size: 20px;}.navbar-toggler:focus", shadowSelector, " {box-shadow: unset;outline: unset !important;}@media only screen and (min-width: 1024px) {.navbar-nav", shadowSelector, " {position: absolute;}.nav-item", shadowSelector, " {height: 87px;align-items: center;display: flex;margin-top: 0px;}.nav-icon", shadowSelector, " {position: relative;top: 5px;}.nav-item:hover", shadowSelector, " {border-bottom: 5px solid var(--edd-primary-color);color: var(--edd-hover-color) !important;}.nav-item:hover", shadowSelector, " > .nav-link", shadowSelector, " {color: var(--edd-hover-color) !important;}.nav-item:hover", shadowSelector, " > .nav-link", shadowSelector, " > .nav-icon", shadowSelector, " {margin-top: 4.4px;}}@media only screen and (min-width: 1280px) {.nav-icon", shadowSelector, " {font-size: 23px;position: relative;top: 5px;}}@media only screen and (max-width: 1024px) {.nav-link", shadowSelector, " span", shadowSelector, " {padding: 6px;}}@media only screen and (min-width: 991px) {.nav-icon", shadowSelector, " {font-size: 21px;}}@media only screen and (max-width: 991px) {.nav-item:not(:last-child)", shadowSelector, " {border-bottom: 1px solid rgb(225, 242, 247);}}@media only screen and (max-width: 769px) {", shadowSelector, "{font-family: var(--edd-default-font-family);font-size: var(--edd-default-font-size);}.navbar", shadowSelector, " .container", shadowSelector, " {padding: 0px;margin: 0px !important;}.navbar-brand", shadowSelector, " {padding: 0px 28px;}.nav-item", shadowSelector, " {padding-left: 12px;}.navbar-toggler", shadowSelector, " {right: 22px;position: relative;padding: 0px;}.nav-item:hover", shadowSelector, " > .nav-link", shadowSelector, " > .nav-icon", shadowSelector, ", .nav-item:focus", shadowSelector, " > .nav-link", shadowSelector, " > .nav-icon", shadowSelector, ", .nav-item:active", shadowSelector, " > .nav-link", shadowSelector, " > .nav-icon", shadowSelector, " {color: var(--edd-hover-color) !important;}.navbar-brand", shadowSelector, " {padding-bottom: 10px;}.navbar", shadowSelector, " {padding: 11px 0px 0px;}.nav-icon", shadowSelector, " {font-size: 25px;}.nav-icon.ca-gov-icon-arrow-fill-left", shadowSelector, " {font-size: 22px;}.nav-link", shadowSelector, " {padding: 18px 0px;}}@media only screen and (max-width: 370px) {.navbar-brand", shadowSelector, " {width: 180px;}}.navbar-brand", shadowSelector, ", .nav-link", shadowSelector, " {background-image: none;}.navbar-collapse.showMenu", shadowSelector, " {max-height: 290px;}.navbar-collapse.hideMenu", shadowSelector, " {max-height: 0px;overflow: auto;}.nav-icon3", shadowSelector, " {height: 50px;transform: rotate(0deg);transition: 0.5s ease-in-out;}@media only screen and (width: 1024px) {.nav-link", shadowSelector, " {font-size: 16px;letter-spacing: 0px;line-height: 20px;}ul.navbar-nav", shadowSelector, " li", shadowSelector, " {padding: 0em 1em;}}@media only screen and (min-width: 768px) {.navbar-brand", shadowSelector, " img", shadowSelector, " {width: 110.5px;height: 65px;max-width: none;}}@media only screen and (max-width: 768px) {.navbar-brand", shadowSelector, " img", shadowSelector, " {width: 85px;height: 50px;max-width: none;}}"].join("");
  }
  var navigation_default = [stylesheet7];

  // myedd-app/modules/c/navigation/navigation.html
  var $fragment14 = parseFragment`<a class="navbar-brand${0}" href="javascript:void(0)"${2}><img${"a1:src"} class="d-none d-lg-block d-md-block${0}" alt="EDD Employment Development Department State of California Home"${2}><img${"a2:src"} class="d-block d-lg-none d-md-none${0}" alt="EDD Employment Development Department State of California Home"${2}></a>`;
  var $fragment23 = parseFragment`<button class="navbar-toggler nav-icon3${0}" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNavDropdown"${"a0:aria-controls"} aria-expanded="false" aria-label="Toggle navigation"${2}><span class="navbar-toggler-icon open${0}"${2}></span></button>`;
  var $fragment33 = parseFragment`<div class="navbar-collapse hideMenu${0}"${"a0:id"}${2}><ul class="navbar-nav${0}"${2}><li class="nav-item${0}"${2}><a class="nav-link d-lg-grid text-lg-center active home-icon${0}" aria-current="page" href="javascript:void(0)"${2}><span class="ca-gov-icon-home nav-icon home-icon${0}" aria-hidden="true"${2}></span>${"t5"}</a></li><li class="nav-item${0}"${2}><a class="nav-link d-lg-grid text-lg-center profile-icon${0}" href="javascript:void(0)"${2}><span class="ca-gov-icon-person nav-icon profile-icon${0}" aria-hidden="true"${2}></span>${"t9"}</a></li><li class="nav-item${0}"${2}><a class="nav-link d-lg-grid text-lg-center logout-icon${0}" href="javascript:void(0)"${2}><span class="ca-gov-icon-arrow-fill-left nav-icon logout-icon${0}" aria-hidden="true"${2}></span>${"t13"}</a></li></ul></div>`;
  var stc05 = {
    classMap: {
      "navbar": true,
      "navbar-expand-lg": true,
      "navbar-light": true,
      "bg-light": true,
      "gold-bar": true
    },
    key: 0
  };
  var stc13 = {
    classMap: {
      "container": true
    },
    key: 1
  };
  function tmpl5($api, $cmp, $slotset, $ctx) {
    const { sp: api_static_part, st: api_static_fragment, gid: api_scoped_id, b: api_bind, d: api_dynamic_text, h: api_element } = $api;
    const { _m0, _m1, _m2, _m3, _m4 } = $ctx;
    return [api_element("nav", stc05, [api_element("div", stc13, [api_static_fragment($fragment14, 3, [api_static_part(1, {
      attrs: {
        "src": $cmp.logo_large
      }
    }, null), api_static_part(2, {
      attrs: {
        "src": $cmp.logo_small
      }
    }, null)]), $cmp.navbar ? api_static_fragment($fragment23, 5, [api_static_part(0, {
      on: _m1 || ($ctx._m1 = {
        "click": api_bind($cmp.toggleNavbar)
      }),
      attrs: {
        "aria-controls": api_scoped_id("navbarNavDropdown")
      }
    }, null)]) : null, $cmp.navbar ? api_static_fragment($fragment33, 7, [api_static_part(0, {
      attrs: {
        "id": api_scoped_id("navbarNavDropdown")
      }
    }, null), api_static_part(3, {
      on: _m2 || ($ctx._m2 = {
        "click": api_bind($cmp.handleHome)
      })
    }, null), api_static_part(5, null, " " + api_dynamic_text($cmp.label.Home_myEDD_Home)), api_static_part(7, {
      on: _m3 || ($ctx._m3 = {
        "click": api_bind($cmp.handleProfile)
      })
    }, null), api_static_part(9, null, " " + api_dynamic_text($cmp.label.Profile_My_Profile)), api_static_part(11, {
      on: _m4 || ($ctx._m4 = {
        "click": api_bind($cmp.handleLogout)
      })
    }, null), api_static_part(13, null, " " + api_dynamic_text($cmp.label.Log_out))]) : null])])];
  }
  var navigation_default2 = registerTemplate(tmpl5);
  tmpl5.stylesheets = [];
  tmpl5.stylesheetToken = "lwc-2li8muptdga";
  if (navigation_default) {
    tmpl5.stylesheets.push.apply(tmpl5.stylesheets, navigation_default);
  }
  if (empty_scoped_default) {
    tmpl5.stylesheets.push.apply(tmpl5.stylesheets, empty_scoped_default);
  }
  freezeTemplate(tmpl5);

  // myedd-app/modules/c/labels/labels.js
  var labels_default = {
    Welcome_Message: "myEDD connects you to unemployment, disability, paid family leave, and benefit overpayment services.",
    Benefits_Portal: "Welcome to myEDD",
    Login: "Log In",
    Email: "Email",
    Password: "Password",
    Forgot_your_password: "Forgot password?",
    Don_t_have_an_account: "Don't have an account?",
    Create_Account: "Create Account",
    Login_Failed_Header: "Login Failed",
    Invalid_Login_Error_Note: "The email or password you entered does not match our records.",
    Required_Field: "Required Field",
    Email_Required: "Email is required.",
    Password_Required: "Password is required.",
    Show: "Show",
    Hide: "Hide",
    Use_Length: "Use 8 to 72 characters",
    Use_UpperLowercases: "Use uppercase and lowercase letters",
    Use_Number: "Use a number",
    Use_Symbol: "Use a symbol (such as !@#$)",
    Skip_To_Main: "Skip to Main Content",
    Home_myEDD_Home: "myEDD Home",
    Profile_My_Profile: "My Profile",
    Log_out: "Log Out",
    Contact_EDD: "Contact EDD",
    Conditions_of_Use: "Conditions of Use",
    Privacy_Policy: "Privacy Policy",
    Accessibility: "Accessibility",
    copyright: "Copyright \xA9 2026 State of California",
    leaving_Popup_Header: "Leaving myEDD",
    leaving_Popup_Body: "This link will open in a new tab. Your myEDD session will expire in 30 minutes.",
    Cancel_Button: "Cancel",
    Continue_Button: "Continue",
    CA_gov: "CA.gov",
    English: "English"
  };

  // myedd-app/modules/c/navigation/navigation.js
  var Navigation = class extends LightningElement {
    constructor(...args) {
      super(...args);
      this.navbar = false;
      this.languageChosen = "en_US";
      this.label = labels_default;
      this.logo_large = "/myedd/static/img/edd.svg";
      this.logo_small = "/myedd/static/img/edd.svg";
    }
    navigate(url) {
      window.location.assign(url);
    }
    handleHome(e) {
      e.preventDefault();
      this.navigate("/myedd/s/");
    }
    handleProfile(e) {
      e.preventDefault();
      this.navigate("/myedd/s/scpprofile");
    }
    handleLogout(e) {
      e.preventDefault();
      this.navigate("/myedd/s/logout");
    }
    toggleNavbar() {
      const menu = this.template.querySelector(".navbar-collapse");
      if (menu) menu.classList.toggle("hideMenu");
    }
    /*LWC compiler v9.7.1*/
  };
  registerDecorators(Navigation, {
    publicProps: {
      navbar: {
        config: 0
      },
      languageChosen: {
        config: 0
      }
    },
    fields: ["label", "logo_large", "logo_small"]
  });
  var __lwc_component_class_internal5 = registerComponent(Navigation, {
    tmpl: navigation_default2,
    sel: "c-navigation",
    apiVersion: 66
  });
  var navigation_default3 = __lwc_component_class_internal5;

  // myedd-app/modules/c/globalHeader/globalHeader.html
  var stc06 = {
    attrs: {
      "role": "banner"
    },
    key: 0
  };
  var stc14 = {
    key: 2
  };
  function tmpl6($api, $cmp, $slotset, $ctx) {
    const { c: api_custom_element, b: api_bind, h: api_element } = $api;
    const { _m0, _m1 } = $ctx;
    return [api_element("header", stc06, [$cmp.showTimer ? api_custom_element("c-scp-timer", scpTimer_default3, {
      props: {
        "count": $cmp.counter,
        "pageName": $cmp.pageName
      },
      key: 1
    }) : null, api_custom_element("c-alert-banner", alertBanner_default3, stc14), api_custom_element("c-utility-header", utilityHeader_default3, {
      key: 3,
      on: _m0 || ($ctx._m0 = {
        "trackmodal": api_bind($cmp.handleModal)
      })
    }), api_custom_element("c-navigation", navigation_default3, {
      props: {
        "navbar": $cmp.navbar,
        "languageChosen": $cmp.defaultLanguage
      },
      key: 4,
      on: _m1 || ($ctx._m1 = {
        "trackmodal": api_bind($cmp.handleModal)
      })
    })])];
  }
  var globalHeader_default2 = registerTemplate(tmpl6);
  tmpl6.stylesheets = [];
  tmpl6.stylesheetToken = "lwc-5dfrd4sgce";
  if (globalHeader_default) {
    tmpl6.stylesheets.push.apply(tmpl6.stylesheets, globalHeader_default);
  }
  if (empty_scoped_default) {
    tmpl6.stylesheets.push.apply(tmpl6.stylesheets, empty_scoped_default);
  }
  freezeTemplate(tmpl6);

  // myedd-app/modules/c/globalHeader/globalHeader.js
  var GlobalHeader = class extends LightningElement {
    constructor(...args) {
      super(...args);
      this.navbar = false;
      this.defaultLanguage = "en_US";
      this.pageName = void 0;
      this.showTimer = false;
      this.counter = 30;
    }
    handleModal(e) {
      this.dispatchEvent(new CustomEvent("trackmodal", {
        detail: e.detail
      }));
    }
    /*LWC compiler v9.7.1*/
  };
  registerDecorators(GlobalHeader, {
    publicProps: {
      navbar: {
        config: 0
      },
      defaultLanguage: {
        config: 0
      },
      pageName: {
        config: 0
      },
      showTimer: {
        config: 0
      }
    },
    fields: ["counter"]
  });
  var __lwc_component_class_internal6 = registerComponent(GlobalHeader, {
    tmpl: globalHeader_default2,
    sel: "c-global-header",
    apiVersion: 66
  });
  var globalHeader_default3 = __lwc_component_class_internal6;

  // myedd-app/modules/c/card/card.css
  function stylesheet8(token, useActualHostSelector, useNativeDirPseudoclass) {
    var shadowSelector = token ? "[" + token + "]" : "";
    var hostSelector = token ? "[" + token + "-host]" : "";
    var suffixToken = token ? "-" + token : "";
    return (useActualHostSelector ? ":host {" : hostSelector + " {") + "--card-header-font-family: var(--site-body-font);--card-header-font-weight: 500;--card-header-font-size: 24px;--card-body-font-weight: 400;--card-body-font-size: 20px;}.card" + shadowSelector + " {border-radius: 8px;border: 1px solid transparent;}.card-error-border" + shadowSelector + " {border-left: 8px solid #d24532;background: #fdf3f2;}.card-success-border" + shadowSelector + " {border-left: 8px solid #16872e;background: #f1f8f3;}.card-warning-border" + shadowSelector + " {border-left: 8px solid #fdb81e;background: #fff9ec;}.card-style" + shadowSelector + " {padding: 20px 24px;}h2" + shadowSelector + " {display: flex;align-items: flex-start;gap: 10px;margin: 0 0 6px;font-family: var(--card-header-font-family), sans-serif;font-weight: var(--card-header-font-weight);font-size: var(--card-header-font-size);line-height: 30px;}.card-icon" + shadowSelector + " {font-size: 22px;line-height: 30px;}.card-error" + shadowSelector + " .card-icon" + shadowSelector + " {color: #d24532;}.card-success" + shadowSelector + " .card-icon" + shadowSelector + " {color: #16872e;}.card-warning" + shadowSelector + " .card-icon" + shadowSelector + " {color: #b26a00;}.card-body-text" + shadowSelector + " {font-family: var(--card-body-font-family, var(--site-body-font)), sans-serif;font-weight: var(--card-body-font-weight);font-size: var(--card-body-font-size);line-height: 30px;color: #333;}";
  }
  var card_default = [stylesheet8];

  // myedd-app/modules/c/card/card.html
  var $fragment15 = parseFragment`<div${"c0"}${"a0:data-id"} tabindex="-1"${2}><div${"c1"}${2}><h2${"a2:id"}${3}><span${"c3"} aria-hidden="true"${2}></span><span class="card-title-text${0}"${2}>${"t5"}</span></h2><div class="card-body-text${0}"${"a6:id"}${2}>${"t7"}</div></div></div>`;
  function tmpl7($api, $cmp, $slotset, $ctx) {
    const { ncls: api_normalize_class_name, gid: api_scoped_id, d: api_dynamic_text, sp: api_static_part, st: api_static_fragment } = $api;
    return [api_static_fragment($fragment15, 1, [api_static_part(0, {
      className: api_normalize_class_name($cmp.card),
      attrs: {
        "data-id": $cmp.computedScrollId
      }
    }, null), api_static_part(1, {
      className: api_normalize_class_name($cmp.cardClassList)
    }, null), api_static_part(2, {
      attrs: {
        "id": api_scoped_id("cardTitle")
      }
    }, null), api_static_part(3, {
      className: api_normalize_class_name($cmp.icon)
    }, null), api_static_part(5, null, api_dynamic_text($cmp.header)), api_static_part(6, {
      attrs: {
        "id": api_scoped_id("cardBody")
      }
    }, null), api_static_part(7, null, api_dynamic_text($cmp.body))])];
  }
  var card_default2 = registerTemplate(tmpl7);
  tmpl7.stylesheets = [];
  tmpl7.stylesheetToken = "lwc-1pqcgstvldp";
  if (card_default) {
    tmpl7.stylesheets.push.apply(tmpl7.stylesheets, card_default);
  }
  if (empty_scoped_default) {
    tmpl7.stylesheets.push.apply(tmpl7.stylesheets, empty_scoped_default);
  }
  freezeTemplate(tmpl7);

  // myedd-app/modules/c/card/card.js
  var ICON = {
    error: "ca-gov-icon-info-circle card-icon",
    success: "ca-gov-icon-check-circle card-icon",
    warning: "ca-gov-icon-warning-triangle card-icon"
  };
  var Card = class extends LightningElement {
    constructor(...args) {
      super(...args);
      this.type = "error";
      this.header = void 0;
      this.body = void 0;
    }
    get card() {
      return "card card-" + this.type + "-border";
    }
    get cardClassList() {
      return "card-style slds-p-around_medium card-" + this.type;
    }
    get icon() {
      return ICON[this.type] || ICON.error;
    }
    get computedScrollId() {
      return this.type + "CardContent";
    }
    /*LWC compiler v9.7.1*/
  };
  registerDecorators(Card, {
    publicProps: {
      type: {
        config: 0
      },
      header: {
        config: 0
      },
      body: {
        config: 0
      }
    }
  });
  var __lwc_component_class_internal7 = registerComponent(Card, {
    tmpl: card_default2,
    sel: "c-card",
    apiVersion: 66
  });
  var card_default3 = __lwc_component_class_internal7;

  // myedd-app/modules/c/inputEmail/inputEmail.css
  function stylesheet9(token, useActualHostSelector, useNativeDirPseudoclass) {
    var shadowSelector = token ? "[" + token + "]" : "";
    var hostSelector = token ? "[" + token + "-host]" : "";
    var suffixToken = token ? "-" + token : "";
    return [useActualHostSelector ? ":host {" : hostSelector + " {", "--edd-primary-color: #046B99;--edd-default-font-color: #333333;--edd-primary-font-color: #FFFFFF;--edd-default-font-size: 20px;--edd-default-font-family: 'Public Sans', sans-serif;--edd-danger-color: #D24532;--edd-input-focus-color: #9746FF;--edd-secondary-button-color: #555555;--edd-understated-color: #E1F2F7;--edd-success-color: #16872E;--edd-warning-color: #FDB81E;--edd-btn-default-border-color: #555555;--edd-hover-color: #B55E00;--edd-secondary-font-family: 'Bree Serif', sans-serif;--edd-default-letter-spacing: 0.3px;--edd-default-line-height: 30px;--edd-default-line-height-mobile: 30px;}", shadowSelector, "{font-family: var(--edd-default-font-family);font-size: var(--edd-default-font-size);color: var(--edd-default-font-color);line-height: var(--edd-default-line-height);letter-spacing: var(--edd-default-letter-spacing);}.container-fluid", shadowSelector, " {background-color: rgb(255, 255, 255);}.edd-form-information", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .edd-mr-bottom-header", shadowSelector, " {margin-bottom: 30px;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 45px;}.edd-mr-top-bottom", shadowSelector, " {margin-top: 30px !important;margin-bottom: 30px !important;}h1", shadowSelector, ", h2", shadowSelector, ", h3", shadowSelector, ", h4", shadowSelector, ", h5", shadowSelector, ", h6", shadowSelector, ", button", shadowSelector, ", button", shadowSelector, " label", shadowSelector, " {font-family: var(--edd-secondary-font-family);}button", shadowSelector, " label", shadowSelector, " {color: var(--edd-primary-font-color);font-weight: normal;}a", shadowSelector, " {color: var(--edd-primary-color);background-image: linear-gradient(to right, var(--edd-primary-color) 50%, transparent 50%);background-repeat: repeat-x;background-size: 2px 1px;background-position: center bottom 4%;background-origin: padding-box;text-decoration: none !important;}.form-select", shadowSelector, ' {background-image: url("/sfsites/c/resource/ca_icons/caret-down-solid.svg") !important;}.white-background', shadowSelector, " {background-color: rgb(255, 255, 255);}.white-text", shadowSelector, " {color: rgb(255, 255, 255);}.edd-required", shadowSelector, " {color: var(--edd-danger-color);font-weight: bold;font-size: 20px;line-height: unset;}.form-group", shadowSelector, " {margin-bottom: unset;}.left-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0px 0px 28px;}.center-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0px 0px 20px;}.edd-form", shadowSelector, " .edd-link-bottom", shadowSelector, " {padding: 0px 0px 35px;}.edd-body", shadowSelector, " {min-height: 600px;}.required-label", shadowSelector, " {color: var(--edd-danger-color) !important;font-weight: bold;}.slds-form-element__help", shadowSelector, ", .slds-form-element__helper", shadowSelector, ' {--bs-text-opacity: 1;color: rgba(var(--bs-danger-rgb), var(--bs-text-opacity)) !important;font-family: var(--edd-default-font-family) !important;font-size: var(--edd-default-font-size) !important;}input:not([type="checkbox"], [type="radio"])', shadowSelector, ", select", shadowSelector, " {height: 60px;border-radius: 15px;border: 1px solid rgb(136, 136, 136);margin-bottom: 8px;margin-top: 8px;}.form-control:focus", shadowSelector, ", .form-select:focus", shadowSelector, " {box-shadow: unset !important;}input:focus", shadowSelector, ", .edd-input:focus", shadowSelector, " {border: 2px solid rgb(151, 70, 255);outline: unset !important;}.edd-btn:focus", shadowSelector, " {}.edd-password-toggle", shadowSelector, " {float: right;font-size: 20px;cursor: pointer;display: flex;align-items: center;justify-content: unset;position: relative;width: 79px;color: rgb(0, 104, 146);line-height: 18px;}.ca-gov-icon-eye", shadowSelector, '::before {content: "\uE91F";color: rgb(0, 104, 146);font-size: 30px;line-height: 45px;}.ca-gov-icon-eye-slash', shadowSelector, " {color: rgb(0, 104, 146);font-size: 30px;}.card-default", shadowSelector, " {background-color: var(--edd-default-color);}.card-understated", shadowSelector, " {background-color: var(--edd-understated-color);}.card-error", shadowSelector, " {background-color: var(--edd-danger-color);color: white !important;}.card-success", shadowSelector, " {background-color: var(--edd-success-color);color: white !important;}.card-primary", shadowSelector, " {background-color: var(--edd-primary-color);color: white !important;}.card-warning", shadowSelector, " {background-color: var(--edd-warning-color);color: rgb(51, 51, 51) !important;}.card-understated2", shadowSelector, " {background-color: var(--edd-understated-color);}.card-style", shadowSelector, " {min-height: 2.625rem;font-size: 16px;padding-top: 0.5em;}.card-body", shadowSelector, " {font-size: 16px;}.card-default-border", shadowSelector, " {border-color: var(--edd-default-color);}.card-understated-border", shadowSelector, " {border-color: var(--edd-understated-color);}.card-error-border", shadowSelector, " {border-color: var(--edd-danger-color);}.card-success-border", shadowSelector, " {border-color: var(--edd-success-color);}.card-primary-border", shadowSelector, " {border-color: rgb(23, 162, 184);}.card-warning-border", shadowSelector, " {border-color: var(--edd-warning-color);}.card-understated2-border", shadowSelector, " {border-color: var(--edd-understated-color);}.padding-after-icon", shadowSelector, " {padding-right: 0.5rem;}.edd-btn", shadowSelector, " {border-radius: 15px;min-height: 60px;padding: 15px 22px;}.edd-btn", shadowSelector, ", .edd-btn-large", shadowSelector, " {width: 100%;font-size: 21px;}.btn:focus", shadowSelector, " {border-width: medium;border-style: none;border-color: currentcolor;border-image: none;}.edd-btn-primary", shadowSelector, " {color: var(--edd-primary-font-color);background-color: var(--edd-primary-color);border: 1px solid var(--edd-primary-color);}.edd-btn-primary:hover", shadowSelector, " {color: rgb(255, 255, 255);background-color: rgb(3, 83, 118);border: 1px solid rgb(3, 83, 118);}.edd-btn-secondary", shadowSelector, " {color: var(--edd-secondary-button-color);background-color: whitesmoke;border: 1px solid var(--edd-secondary-button-color);}.edd-btn-secondary:hover", shadowSelector, " {color: rgb(2, 55, 78);background-color: rgb(255, 255, 255);border: 1px solid rgb(0, 0, 0);}button", shadowSelector, " .edd-icon", shadowSelector, " {color: rgb(255, 255, 255);padding-right: 13px;font-size: 30px !important;}.valid", shadowSelector, ", .valid", shadowSelector, " i", shadowSelector, ", .valid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-success-color);}.invalid", shadowSelector, ", .invalid", shadowSelector, " i", shadowSelector, ", .invalid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-danger-color);}@media only screen and (min-width: 300px) {.left-div-form", shadowSelector, " {margin: 31px 0px 50px;}.bottom-footer", shadowSelector, " {text-align: center;}}@media only screen and (max-width: 400px) {.edd-btn", shadowSelector, " label", shadowSelector, " {word-break: break-word;}}@media only screen and (min-width: 768px) {.left-div-form", shadowSelector, " {margin: 42px 0px 50px;}.edd-btn", shadowSelector, " {min-width: 8.125rem;width: auto;}.edd-btn-large", shadowSelector, " {min-height: 44px;height: auto;min-width: 220px;width: auto;}.bottom-footer", shadowSelector, " {text-align: start;}.help-links", shadowSelector, " li", shadowSelector, " {padding-right: 30px;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-right: 1rem !important;margin-bottom: 0.5rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-left: 1rem !important;margin-bottom: 0.5rem !important;}}@media only screen and (min-width: 1200px) {.button-style", shadowSelector, " {width: 30%;}.left-div-form", shadowSelector, " {margin: 40px 0px 50px;}.w-max-content", shadowSelector, " {width: max-content;}}@media only screen and (min-width: 1440px) {.button-style", shadowSelector, " {width: 30%;}.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 9.5em !important;}.left-div-form", shadowSelector, " {margin: 40px 0px 50px;}ul.navbar-nav", shadowSelector, " li", shadowSelector, " {padding: 0em 2em;}.nav-icon", shadowSelector, " {font-size: 32px;}}@media screen and (max-width: 1680px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 8.4em !important;}}@media screen and (max-width: 1440px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 5.5em !important;}}@media screen and (max-width: 1366px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 4.5em !important;}}@media screen and (max-width: 1280px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 1em !important;}}@media screen and (max-width: 768px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0px 28px !important;}.help-links", shadowSelector, " {text-align: center;}.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, '::after {content: "|";padding: 5px;color: rgb(255, 255, 255);}.btn-row', shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 35px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 25px;}}@media screen and (min-width: 769px) {.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 45px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .language-link-div.edd-mr-bottom", shadowSelector, " {margin-bottom: 26px;}}@media only screen and (width: 768px) {.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, '::after {content: "";}}.message-header', shadowSelector, " {font-size: 28.8px;}.message-body", shadowSelector, " {line-height: 40px;letter-spacing: 0.3px;}.edd-input-error", shadowSelector, " {box-sizing: border-box;border: 2px solid var(--edd-danger-color) !important;}@media only screen and (width: 768px) {", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 18px !important;}}", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 20px !important;--lwc-heightInput: 60px !important;--slds-c-input-radius-border: 15px !important;--slds-c-input-color-border: #888888 !important;--lwc-colorBorderError: var(--edd-danger-color) !important;}", useActualHostSelector ? ":host .selectQuestion-combo" : hostSelector + " .selectQuestion-combo", shadowSelector, " {--slds-c-input-shadow: unset !important;}.icon-bgcolor", shadowSelector, " {background-color: rgb(218, 165, 32);}.iconspace", shadowSelector, " {padding-right: 5px;}.pt-30", shadowSelector, " {padding-top: 30px;}.ft-inherit", shadowSelector, " {font-size: inherit;line-height: inherit;letter-spacing: inherit;}h1", shadowSelector, " {font-size: 36px;line-height: 44px;letter-spacing: 0.3px;}.help-text", shadowSelector, ", .intro-text", shadowSelector, ", .help-text", shadowSelector, shadowSelector, " > , .intro-text", shadowSelector, shadowSelector, " > {font-size: 24px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ", .body-text", shadowSelector, ", .body-text", shadowSelector, shadowSelector, " > {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}button", shadowSelector, ", button", shadowSelector, " label", shadowSelector, " {font-size: 21px;line-height: 26px;letter-spacing: 0.7px;}.req-text", shadowSelector, ", .req-text", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}@media only screen and (max-width: 769px) {h1", shadowSelector, " {font-size: 32px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ", .help-text", shadowSelector, ", .intro-text", shadowSelector, ", .body-text", shadowSelector, ", .help-text", shadowSelector, shadowSelector, " > , .intro-text", shadowSelector, shadowSelector, " > , .body-text", shadowSelector, shadowSelector, " > {font-size: 20px;line-height: 30px;letter-spacing: 0.1px;}.edd-grp-btn-bottom", shadowSelector, " {margin-bottom: 1rem;}}.form-control-label", shadowSelector, " {line-height: 30px;}.text-danger", shadowSelector, " {color: rgb(210, 69, 50) !important;line-height: 24px;}.skip-link", shadowSelector, " {position: absolute;top: -2px;z-index: 9999;font-size: 15px;margin-left: 10px;background: rgb(255, 251, 251);border-bottom-right-radius: 5px;padding: 0px 8px;transform: translate(-50%, -100%);clip: unset;border-bottom-left-radius: 5px;left: 50% !important;}.skip-link:focus", shadowSelector, " {transform: translate(-50%, 0%);}.skip-link:hover", shadowSelector, " {color: var(--edd-default-font-color);text-decoration: underline !important;}h1:focus-visible", shadowSelector, " {outline: unset;}.main-content", shadowSelector, ' {min-height: unset;}[type="checkbox"]:not(:checked)', shadowSelector, ', [type="checkbox"]:checked', shadowSelector, ' {position: absolute;left: -9999px;}[type="checkbox"]:not(:checked)', shadowSelector, " + label", shadowSelector, ', [type="checkbox"]:checked', shadowSelector, " + label", shadowSelector, ' {display: inline-block;margin-left: 0.5rem;}[type="checkbox"]:not(:checked)', shadowSelector, " + label", shadowSelector, '::before, [type="checkbox"]:checked', shadowSelector, " + label", shadowSelector, '::before {content: "";position: absolute;left: 0px;top: 7px;width: 25px;height: 25px;border: 2px solid rgb(136, 136, 136);background: rgb(255, 255, 255);border-radius: 2px;box-shadow: rgba(0, 0, 0, 0.1) 0px 1px 3px inset;}[type="checkbox"]:not(:checked)', shadowSelector, " + label", shadowSelector, '::after, [type="checkbox"]:checked', shadowSelector, " + label", shadowSelector, '::after {content: "";position: absolute;top: 9px;left: 8px;font-size: 20px;line-height: 1.2;color: rgb(0, 112, 210);transition: 0.2s;font-weight: bold;height: 15px;width: 9px;border-bottom: 4px solid rgb(0, 112, 210);border-right: 4px solid rgb(0, 112, 210);transform: rotate(45deg) !important;}[type="checkbox"]:not(:checked)', shadowSelector, " + label", shadowSelector, '::after {opacity: 0;transform: scale(0);}[type="checkbox"]:checked', shadowSelector, " + label", shadowSelector, '::after {opacity: 1;transform: scale(1);}[type="checkbox"]:disabled:not(:checked)', shadowSelector, " + label", shadowSelector, '::before, [type="checkbox"]:disabled:checked', shadowSelector, " + label", shadowSelector, '::before {box-shadow: none;border-color: rgb(136, 136, 136);background-color: rgb(221, 221, 221);}[type="checkbox"]:disabled:checked', shadowSelector, " + label", shadowSelector, '::after {color: rgb(153, 153, 153);}[type="checkbox"]:disabled', shadowSelector, " + label", shadowSelector, " {color: rgb(170, 170, 170);}.noBottomMargin", shadowSelector, " {margin-bottom: 0px !important;}.errorColor", shadowSelector, " {color: rgb(210, 69, 50);}.edd-required", shadowSelector, " {line-height: var(--edd-default-line-height);}.form-control-label", shadowSelector, " {font-family: var(--input-label-font-family, var(--edd-default-font-family));font-style: normal;font-weight: var(--input-label-font-weight, 700);font-size: var(--input-label-font-size, var(--edd-default-font-size));line-height: var(--input-label-line-height, var(--edd-default-line-height));letter-spacing: var(--input-label-letter-spacing, var(--edd-default-letter-spacing));color: var(--input-label-color, var(--edd-default-font-color));}"].join("");
  }
  var inputEmail_default = [stylesheet9];

  // myedd-app/modules/c/inputEmail/inputEmail.html
  var $fragment16 = parseFragment`<span class="required-label${0}"${2}>*</span>`;
  var $fragment24 = parseFragment`<input type="email" class="form-control edd-input${0}"${"a0:name"}${"a0:id"}${"a0:aria-describedby"}${"a0:placeholder"}${"a0:maxlength"} autocomplete="off"${2}>`;
  var $fragment34 = parseFragment`<p${"c0"}${"a0:id"}${2}><span class="ca-gov-icon-warning-circle edd-required pe-2${0}"${2}></span><span class="errorColor${0}"${2}>${"t3"}</span></p>`;
  var stc07 = {
    classMap: {
      "form-group": true
    },
    key: 0
  };
  function tmpl8($api, $cmp, $slotset, $ctx) {
    const { gid: api_scoped_id, st: api_static_fragment, d: api_dynamic_text, t: api_text, h: api_element, b: api_bind, sp: api_static_part, ncls: api_normalize_class_name } = $api;
    const { _m0, _m1 } = $ctx;
    return [api_element("div", stc07, [api_element("label", {
      attrs: {
        "for": api_scoped_id($cmp.id)
      },
      key: 1
    }, [$cmp.required ? api_static_fragment($fragment16, 3) : null, api_text(api_dynamic_text($cmp.label))]), api_static_fragment($fragment24, 5, [api_static_part(0, {
      on: _m1 || ($ctx._m1 = {
        "input": api_bind($cmp.handleChange)
      }),
      attrs: {
        "name": $cmp.name,
        "id": api_scoped_id($cmp.id),
        "aria-describedby": api_scoped_id("emailError"),
        "placeholder": $cmp.placeholder,
        "maxlength": $cmp.maxLength
      }
    }, null)]), api_static_fragment($fragment34, 7, [api_static_part(0, {
      className: api_normalize_class_name($cmp.errorClass),
      attrs: {
        "id": api_scoped_id("emailError")
      }
    }, null), api_static_part(3, null, api_dynamic_text($cmp.alertText))])])];
  }
  var inputEmail_default2 = registerTemplate(tmpl8);
  tmpl8.stylesheets = [];
  tmpl8.stylesheetToken = "lwc-1c7o0dodh0t";
  if (inputEmail_default) {
    tmpl8.stylesheets.push.apply(tmpl8.stylesheets, inputEmail_default);
  }
  if (empty_scoped_default) {
    tmpl8.stylesheets.push.apply(tmpl8.stylesheets, empty_scoped_default);
  }
  freezeTemplate(tmpl8);

  // myedd-app/modules/c/inputEmail/inputEmail.js
  var InputEmail = class extends LightningElement {
    constructor(...args) {
      super(...args);
      this.name = void 0;
      this.label = void 0;
      this.id = void 0;
      this.placeholder = "";
      this.required = false;
      this.maxLength = void 0;
      this.alertText = "";
    }
    get value() {
      const el = this.template.querySelector("input");
      return el ? el.value : "";
    }
    set value(v) {
      const el = this.template.querySelector("input");
      if (el) el.value = v;
    }
    get errorClass() {
      return "edd-alert-text text-danger" + (this.alertText ? "" : " d-none");
    }
    handleChange(e) {
      this.dispatchEvent(new CustomEvent("change", {
        detail: e.target.value
      }));
    }
    /*LWC compiler v9.7.1*/
  };
  registerDecorators(InputEmail, {
    publicProps: {
      name: {
        config: 0
      },
      label: {
        config: 0
      },
      id: {
        config: 0
      },
      placeholder: {
        config: 0
      },
      required: {
        config: 0
      },
      maxLength: {
        config: 0
      },
      alertText: {
        config: 0
      },
      value: {
        config: 3
      }
    }
  });
  var __lwc_component_class_internal8 = registerComponent(InputEmail, {
    tmpl: inputEmail_default2,
    sel: "c-input-email",
    apiVersion: 66
  });
  var inputEmail_default3 = __lwc_component_class_internal8;

  // myedd-app/modules/c/inputPassword/inputPassword.css
  function stylesheet10(token, useActualHostSelector, useNativeDirPseudoclass) {
    var shadowSelector = token ? "[" + token + "]" : "";
    var hostSelector = token ? "[" + token + "-host]" : "";
    var suffixToken = token ? "-" + token : "";
    return [useActualHostSelector ? ":host {" : hostSelector + " {", "--edd-primary-color: #046B99;--edd-default-font-color: #333333;--edd-primary-font-color: #FFFFFF;--edd-default-font-size: 20px;--edd-default-font-family: 'Public Sans', sans-serif;--edd-danger-color: #D24532;--edd-input-focus-color: #9746FF;--edd-secondary-button-color: #555555;--edd-understated-color: #E1F2F7;--edd-success-color: #16872E;--edd-warning-color: #FDB81E;--edd-btn-default-border-color: #555555;--edd-hover-color: #B55E00;--edd-secondary-font-family: 'Bree Serif', sans-serif;--edd-default-letter-spacing: 0.3px;--edd-default-line-height: 30px;--edd-default-line-height-mobile: 30px;}", shadowSelector, "{font-family: var(--edd-default-font-family);font-size: var(--edd-default-font-size);color: var(--edd-default-font-color);line-height: var(--edd-default-line-height);letter-spacing: var(--edd-default-letter-spacing);}.container-fluid", shadowSelector, " {background-color: rgb(255, 255, 255);}.edd-form-information", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .edd-mr-bottom-header", shadowSelector, " {margin-bottom: 30px;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 45px;}.edd-mr-top-bottom", shadowSelector, " {margin-top: 30px !important;margin-bottom: 30px !important;}h1", shadowSelector, ", h2", shadowSelector, ", h3", shadowSelector, ", h4", shadowSelector, ", h5", shadowSelector, ", h6", shadowSelector, ", button", shadowSelector, ", button", shadowSelector, " label", shadowSelector, " {font-family: var(--edd-secondary-font-family);}button", shadowSelector, " label", shadowSelector, " {color: var(--edd-primary-font-color);font-weight: normal;}a", shadowSelector, " {color: var(--edd-primary-color);background-image: linear-gradient(to right, var(--edd-primary-color) 50%, transparent 50%);background-repeat: repeat-x;background-size: 2px 1px;background-position: center bottom 4%;background-origin: padding-box;text-decoration: none !important;}.form-select", shadowSelector, ' {background-image: url("/sfsites/c/resource/ca_icons/caret-down-solid.svg") !important;}.white-background', shadowSelector, " {background-color: rgb(255, 255, 255);}.white-text", shadowSelector, " {color: rgb(255, 255, 255);}.edd-required", shadowSelector, " {color: var(--edd-danger-color);font-weight: bold;font-size: 20px;line-height: unset;}.form-group", shadowSelector, " {margin-bottom: unset;}.left-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0px 0px 28px;}.center-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0px 0px 20px;}.edd-form", shadowSelector, " .edd-link-bottom", shadowSelector, " {padding: 0px 0px 35px;}.edd-body", shadowSelector, " {min-height: 600px;}.required-label", shadowSelector, " {color: var(--edd-danger-color) !important;font-weight: bold;}.slds-form-element__help", shadowSelector, ", .slds-form-element__helper", shadowSelector, ' {--bs-text-opacity: 1;color: rgba(var(--bs-danger-rgb), var(--bs-text-opacity)) !important;font-family: var(--edd-default-font-family) !important;font-size: var(--edd-default-font-size) !important;}input:not([type="checkbox"], [type="radio"])', shadowSelector, ", select", shadowSelector, " {height: 60px;border-radius: 15px;border: 1px solid rgb(136, 136, 136);margin-bottom: 8px;margin-top: 8px;}.form-control:focus", shadowSelector, ", .form-select:focus", shadowSelector, " {box-shadow: unset !important;}input:focus", shadowSelector, ", .edd-input:focus", shadowSelector, " {border: 2px solid rgb(151, 70, 255);outline: unset !important;}.edd-btn:focus", shadowSelector, " {}.edd-password-toggle", shadowSelector, " {float: right;font-size: 20px;cursor: pointer;display: flex;align-items: center;justify-content: unset;position: relative;width: 79px;color: rgb(0, 104, 146);line-height: 18px;}.ca-gov-icon-eye", shadowSelector, '::before {content: "\uE91F";color: rgb(0, 104, 146);font-size: 30px;line-height: 45px;}.ca-gov-icon-eye-slash', shadowSelector, " {color: rgb(0, 104, 146);font-size: 30px;}.card-default", shadowSelector, " {background-color: var(--edd-default-color);}.card-understated", shadowSelector, " {background-color: var(--edd-understated-color);}.card-error", shadowSelector, " {background-color: var(--edd-danger-color);color: white !important;}.card-success", shadowSelector, " {background-color: var(--edd-success-color);color: white !important;}.card-primary", shadowSelector, " {background-color: var(--edd-primary-color);color: white !important;}.card-warning", shadowSelector, " {background-color: var(--edd-warning-color);color: rgb(51, 51, 51) !important;}.card-understated2", shadowSelector, " {background-color: var(--edd-understated-color);}.card-style", shadowSelector, " {min-height: 2.625rem;font-size: 16px;padding-top: 0.5em;}.card-body", shadowSelector, " {font-size: 16px;}.card-default-border", shadowSelector, " {border-color: var(--edd-default-color);}.card-understated-border", shadowSelector, " {border-color: var(--edd-understated-color);}.card-error-border", shadowSelector, " {border-color: var(--edd-danger-color);}.card-success-border", shadowSelector, " {border-color: var(--edd-success-color);}.card-primary-border", shadowSelector, " {border-color: rgb(23, 162, 184);}.card-warning-border", shadowSelector, " {border-color: var(--edd-warning-color);}.card-understated2-border", shadowSelector, " {border-color: var(--edd-understated-color);}.padding-after-icon", shadowSelector, " {padding-right: 0.5rem;}.edd-btn", shadowSelector, " {border-radius: 15px;min-height: 60px;padding: 15px 22px;}.edd-btn", shadowSelector, ", .edd-btn-large", shadowSelector, " {width: 100%;font-size: 21px;}.btn:focus", shadowSelector, " {border-width: medium;border-style: none;border-color: currentcolor;border-image: none;}.edd-btn-primary", shadowSelector, " {color: var(--edd-primary-font-color);background-color: var(--edd-primary-color);border: 1px solid var(--edd-primary-color);}.edd-btn-primary:hover", shadowSelector, " {color: rgb(255, 255, 255);background-color: rgb(3, 83, 118);border: 1px solid rgb(3, 83, 118);}.edd-btn-secondary", shadowSelector, " {color: var(--edd-secondary-button-color);background-color: whitesmoke;border: 1px solid var(--edd-secondary-button-color);}.edd-btn-secondary:hover", shadowSelector, " {color: rgb(2, 55, 78);background-color: rgb(255, 255, 255);border: 1px solid rgb(0, 0, 0);}button", shadowSelector, " .edd-icon", shadowSelector, " {color: rgb(255, 255, 255);padding-right: 13px;font-size: 30px !important;}.valid", shadowSelector, ", .valid", shadowSelector, " i", shadowSelector, ", .valid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-success-color);}.invalid", shadowSelector, ", .invalid", shadowSelector, " i", shadowSelector, ", .invalid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-danger-color);}@media only screen and (min-width: 300px) {.left-div-form", shadowSelector, " {margin: 31px 0px 50px;}.bottom-footer", shadowSelector, " {text-align: center;}}@media only screen and (max-width: 400px) {.edd-btn", shadowSelector, " label", shadowSelector, " {word-break: break-word;}}@media only screen and (min-width: 768px) {.left-div-form", shadowSelector, " {margin: 42px 0px 50px;}.edd-btn", shadowSelector, " {min-width: 8.125rem;width: auto;}.edd-btn-large", shadowSelector, " {min-height: 44px;height: auto;min-width: 220px;width: auto;}.bottom-footer", shadowSelector, " {text-align: start;}.help-links", shadowSelector, " li", shadowSelector, " {padding-right: 30px;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-right: 1rem !important;margin-bottom: 0.5rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-left: 1rem !important;margin-bottom: 0.5rem !important;}}@media only screen and (min-width: 1200px) {.button-style", shadowSelector, " {width: 30%;}.left-div-form", shadowSelector, " {margin: 40px 0px 50px;}.w-max-content", shadowSelector, " {width: max-content;}}@media only screen and (min-width: 1440px) {.button-style", shadowSelector, " {width: 30%;}.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 9.5em !important;}.left-div-form", shadowSelector, " {margin: 40px 0px 50px;}ul.navbar-nav", shadowSelector, " li", shadowSelector, " {padding: 0em 2em;}.nav-icon", shadowSelector, " {font-size: 32px;}}@media screen and (max-width: 1680px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 8.4em !important;}}@media screen and (max-width: 1440px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 5.5em !important;}}@media screen and (max-width: 1366px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 4.5em !important;}}@media screen and (max-width: 1280px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 1em !important;}}@media screen and (max-width: 768px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0px 28px !important;}.help-links", shadowSelector, " {text-align: center;}.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, '::after {content: "|";padding: 5px;color: rgb(255, 255, 255);}.btn-row', shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 35px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 25px;}}@media screen and (min-width: 769px) {.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 45px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .language-link-div.edd-mr-bottom", shadowSelector, " {margin-bottom: 26px;}}@media only screen and (width: 768px) {.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, '::after {content: "";}}.message-header', shadowSelector, " {font-size: 28.8px;}.message-body", shadowSelector, " {line-height: 40px;letter-spacing: 0.3px;}.edd-input-error", shadowSelector, " {box-sizing: border-box;border: 2px solid var(--edd-danger-color) !important;}@media only screen and (width: 768px) {", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 18px !important;}}", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 20px !important;--lwc-heightInput: 60px !important;--slds-c-input-radius-border: 15px !important;--slds-c-input-color-border: #888888 !important;--lwc-colorBorderError: var(--edd-danger-color) !important;}", useActualHostSelector ? ":host .selectQuestion-combo" : hostSelector + " .selectQuestion-combo", shadowSelector, " {--slds-c-input-shadow: unset !important;}.icon-bgcolor", shadowSelector, " {background-color: rgb(218, 165, 32);}.iconspace", shadowSelector, " {padding-right: 5px;}.pt-30", shadowSelector, " {padding-top: 30px;}.ft-inherit", shadowSelector, " {font-size: inherit;line-height: inherit;letter-spacing: inherit;}h1", shadowSelector, " {font-size: 36px;line-height: 44px;letter-spacing: 0.3px;}.help-text", shadowSelector, ", .intro-text", shadowSelector, ", .help-text", shadowSelector, shadowSelector, " > , .intro-text", shadowSelector, shadowSelector, " > {font-size: 24px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ", .body-text", shadowSelector, ", .body-text", shadowSelector, shadowSelector, " > {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}button", shadowSelector, ", button", shadowSelector, " label", shadowSelector, " {font-size: 21px;line-height: 26px;letter-spacing: 0.7px;}.req-text", shadowSelector, ", .req-text", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}@media only screen and (max-width: 769px) {h1", shadowSelector, " {font-size: 32px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ", .help-text", shadowSelector, ", .intro-text", shadowSelector, ", .body-text", shadowSelector, ", .help-text", shadowSelector, shadowSelector, " > , .intro-text", shadowSelector, shadowSelector, " > , .body-text", shadowSelector, shadowSelector, " > {font-size: 20px;line-height: 30px;letter-spacing: 0.1px;}.edd-grp-btn-bottom", shadowSelector, " {margin-bottom: 1rem;}}.form-control-label", shadowSelector, " {line-height: 30px;}.text-danger", shadowSelector, " {color: rgb(210, 69, 50) !important;line-height: 24px;}.skip-link", shadowSelector, " {position: absolute;top: -2px;z-index: 9999;font-size: 15px;margin-left: 10px;background: rgb(255, 251, 251);border-bottom-right-radius: 5px;padding: 0px 8px;transform: translate(-50%, -100%);clip: unset;border-bottom-left-radius: 5px;left: 50% !important;}.skip-link:focus", shadowSelector, " {transform: translate(-50%, 0%);}.skip-link:hover", shadowSelector, " {color: var(--edd-default-font-color);text-decoration: underline !important;}h1:focus-visible", shadowSelector, " {outline: unset;}.main-content", shadowSelector, ' {min-height: unset;}[type="checkbox"]:not(:checked)', shadowSelector, ', [type="checkbox"]:checked', shadowSelector, ' {position: absolute;left: -9999px;}[type="checkbox"]:not(:checked)', shadowSelector, " + label", shadowSelector, ', [type="checkbox"]:checked', shadowSelector, " + label", shadowSelector, ' {display: inline-block;margin-left: 0.5rem;}[type="checkbox"]:not(:checked)', shadowSelector, " + label", shadowSelector, '::before, [type="checkbox"]:checked', shadowSelector, " + label", shadowSelector, '::before {content: "";position: absolute;left: 0px;top: 7px;width: 25px;height: 25px;border: 2px solid rgb(136, 136, 136);background: rgb(255, 255, 255);border-radius: 2px;box-shadow: rgba(0, 0, 0, 0.1) 0px 1px 3px inset;}[type="checkbox"]:not(:checked)', shadowSelector, " + label", shadowSelector, '::after, [type="checkbox"]:checked', shadowSelector, " + label", shadowSelector, '::after {content: "";position: absolute;top: 9px;left: 8px;font-size: 20px;line-height: 1.2;color: rgb(0, 112, 210);transition: 0.2s;font-weight: bold;height: 15px;width: 9px;border-bottom: 4px solid rgb(0, 112, 210);border-right: 4px solid rgb(0, 112, 210);transform: rotate(45deg) !important;}[type="checkbox"]:not(:checked)', shadowSelector, " + label", shadowSelector, '::after {opacity: 0;transform: scale(0);}[type="checkbox"]:checked', shadowSelector, " + label", shadowSelector, '::after {opacity: 1;transform: scale(1);}[type="checkbox"]:disabled:not(:checked)', shadowSelector, " + label", shadowSelector, '::before, [type="checkbox"]:disabled:checked', shadowSelector, " + label", shadowSelector, '::before {box-shadow: none;border-color: rgb(136, 136, 136);background-color: rgb(221, 221, 221);}[type="checkbox"]:disabled:checked', shadowSelector, " + label", shadowSelector, '::after {color: rgb(153, 153, 153);}[type="checkbox"]:disabled', shadowSelector, " + label", shadowSelector, " {color: rgb(170, 170, 170);}.noBottomMargin", shadowSelector, " {margin-bottom: 0px !important;}strong", shadowSelector, " {color: rgb(210, 69, 50);}.input-group-text", shadowSelector, " {height: 60px;font-weight: 500;border-radius: 15px;border-top: 1px solid rgb(136, 136, 136);border-right: 1px solid rgb(136, 136, 136);border-bottom: 1px solid rgb(136, 136, 136);border-image: none;background-color: white;border-left: unset;min-width: 117px;margin-bottom: 8px;margin-top: 8px;}input", shadowSelector, " {padding-right: 0px;border-right: unset !important;}.border-color", shadowSelector, " {border-top-color: ;border-top-style: ;border-top-width: ;border-right-color: ;border-right-style: ;border-right-width: ;border-bottom-color: ;border-bottom-style: ;border-bottom-width: ;border-image-source: ;border-image-slice: ;border-image-width: ;border-image-outset: ;border-image-repeat: ;border-left: unset;}.password-icon", shadowSelector, " {border: 2px solid var(--edd-input-focus-color);}.edd-password-toggle:focus", shadowSelector, ", .edd-password-toggle:focus-visible", shadowSelector, ", .input-group-text:focus", shadowSelector, ", .input-group-text:focus-visible", shadowSelector, " {outline: none !important;box-shadow: none !important;}.edd-password-toggle:focus-visible", shadowSelector, ", .edd-password-toggle.password-icon", shadowSelector, " {border: 2px solid var(--edd-input-focus-color) !important;}.width-auto", shadowSelector, " {width: auto;}.custom-width-input-password-vi", shadowSelector, " {width: 8.806rem;}.custom-width-input-password-hy", shadowSelector, " {width: 10.375rem;}.custom-width-input-password-tl", shadowSelector, " {width: 8.125rem;}.toAddCss", shadowSelector, " i", shadowSelector, " {display: inline-block;}.ulcs", shadowSelector, " {display: flex;align-items: baseline;}.ca-gov-icon-close-mark", shadowSelector, ", .ca-gov-icon-check-mark", shadowSelector, " {position: relative;font-size: 18px;padding-right: 8.5px;}.edd-input-error", shadowSelector, " {box-sizing: border-box;border-top-color: !important;border-top-style: !important;border-top-width: !important;border-right-color: !important;border-right-width: !important;border-bottom-color: !important;border-bottom-style: !important;border-bottom-width: !important;border-left-color: !important;border-left-style: !important;border-left-width: !important;border-image-source: !important;border-image-slice: !important;border-image-width: !important;border-image-outset: !important;border-image-repeat: !important;border-right-style: none !important;}.edd-input-toggle-error", shadowSelector, " {box-sizing: border-box;border-top-color: !important;border-top-style: !important;border-top-width: !important;border-right-color: !important;border-right-style: !important;border-right-width: !important;border-bottom-color: !important;border-bottom-style: !important;border-bottom-width: !important;border-left-color: !important;border-left-width: !important;border-image-source: !important;border-image-slice: !important;border-image-width: !important;border-image-outset: !important;border-image-repeat: !important;border-left-style: none !important;}.pwd-req-set", shadowSelector, " i", shadowSelector, " {font-weight: bold;font-size: 25px;}.pwd-req-set", shadowSelector, " p", shadowSelector, " {font-size: 20px;line-height: 18px;letter-spacing: 0.3px;margin-top: 8px;}.pwd-req-set", shadowSelector, " p", shadowSelector, " {}.pwd-req-set", shadowSelector, " p", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}.pwd-req-set", shadowSelector, " p:not(:first-child)", shadowSelector, " {margin-top: 16px;}.pwd-req-set", shadowSelector, " p:last-child", shadowSelector, " {margin-bottom: 16px;}.eye-m-icon", shadowSelector, " {margin-top: 4px;}.eye-width-spn", shadowSelector, " {width: 38px;}.set-icon", shadowSelector, " {padding-top: 0.2rem;}.form-control-label", shadowSelector, " {font-family: var(--input-label-font-family, var(--edd-default-font-family));font-style: normal;font-weight: var(--input-label-font-weight, 700);font-size: var(--input-label-font-size, var(--edd-default-font-size));line-height: var(--input-label-line-height, var(--edd-default-line-height));letter-spacing: var(--input-label-letter-spacing, var(--edd-default-letter-spacing));}.edd-password-toggle", shadowSelector, " {font-family: var(--password-toggle-font-family, var(--edd-default-font-family));font-style: normal;font-weight: var(--password-toggle-font-weight, 500);font-size: var(--password-toggle-font-size, 20px);line-height: var(--password-toggle-line-height, 18px);letter-spacing: var(--password-toggle-letter-spacing, 0.3px);color: var(--password-toggle-color, #006892);}.ca-gov-icon-eye", shadowSelector, ", .ca-gov-icon-eye-slash", shadowSelector, ", .ca-gov-icon-eye", shadowSelector, "::before, .ca-gov-icon-eye-slash", shadowSelector, "::before {color: var(--password-icon-color, #006892);font-size: var(--password-icon-size, 30px);line-height: var(--password-icon-line-height, 45px);}"].join("");
  }
  var inputPassword_default = [stylesheet10];

  // myedd-app/modules/c/inputPassword/inputPassword.html
  var $fragment17 = parseFragment`<span class="required-label${0}"${2}>*</span>`;
  var $fragment25 = parseFragment`<div class="input-group${0}"${2}><input type="password" class="form-control password-field${0}"${"a1:name"}${"a1:id"}${"a1:aria-describedby"}${"a1:placeholder"}${"a1:maxlength"}${2}><span class="input-group-text edd-password-toggle set-visibility${0}" tabindex="0" role="button"${2}><i${"c3"}${2}></i>${"t4"}</span></div>`;
  var $fragment35 = parseFragment`<p${"a0:data-id"}${"c0"}${2}><i${"c1"} role="img"${"a1:aria-label"} tabindex="-1"${2}></i>${"t2"}</p>`;
  var $fragment4 = parseFragment`<p${"c0"}${"a0:id"}${2}><span class="ca-gov-icon-warning-circle edd-required pe-2${0}"${2}></span><span class="errorColor${0}"${2}>${"t3"}</span></p>`;
  var stc08 = {
    classMap: {
      "form-group": true
    },
    key: 0
  };
  var stc15 = {
    classMap: {
      "pwd-req-set": true
    },
    key: 6
  };
  function tmpl9($api, $cmp, $slotset, $ctx) {
    const { gid: api_scoped_id, st: api_static_fragment, d: api_dynamic_text, t: api_text, h: api_element, b: api_bind, ncls: api_normalize_class_name, sp: api_static_part, k: api_key, i: api_iterator } = $api;
    const { _m0, _m1 } = $ctx;
    return [api_element("div", stc08, [api_element("label", {
      attrs: {
        "for": api_scoped_id($cmp.id)
      },
      key: 1
    }, [$cmp.required ? api_static_fragment($fragment17, 3) : null, api_text(api_dynamic_text($cmp.label))]), api_static_fragment($fragment25, 5, [api_static_part(1, {
      on: _m0 || ($ctx._m0 = {
        "input": api_bind($cmp.handleChange)
      }),
      attrs: {
        "name": $cmp.name,
        "id": api_scoped_id($cmp.id),
        "aria-describedby": api_scoped_id("passwordError"),
        "placeholder": $cmp.placeholder,
        "maxlength": $cmp.maxLength
      }
    }, null), api_static_part(2, {
      on: _m1 || ($ctx._m1 = {
        "click": api_bind($cmp.toggleVisibility),
        "keydown": api_bind($cmp.handleKeyDown)
      })
    }, null), api_static_part(3, {
      className: api_normalize_class_name($cmp.toggleIconClass)
    }, null), api_static_part(4, null, " " + api_dynamic_text($cmp.visibility))]), $cmp.validateSet ? api_element("div", stc15, api_iterator($cmp.rules, function(r) {
      return api_static_fragment($fragment35, api_key(8, r.id), [api_static_part(0, {
        className: api_normalize_class_name(r.rowClass),
        attrs: {
          "data-id": r.id
        }
      }, null), api_static_part(1, {
        className: api_normalize_class_name(r.iconClass),
        attrs: {
          "aria-label": r.iconAria
        }
      }, null), api_static_part(2, null, api_dynamic_text(r.label))]);
    })) : null, api_static_fragment($fragment4, 10, [api_static_part(0, {
      className: api_normalize_class_name($cmp.errorClass),
      attrs: {
        "id": api_scoped_id("passwordError")
      }
    }, null), api_static_part(3, null, api_dynamic_text($cmp.alertText))])])];
  }
  var inputPassword_default2 = registerTemplate(tmpl9);
  tmpl9.stylesheets = [];
  tmpl9.stylesheetToken = "lwc-4qhiafgmhjp";
  if (inputPassword_default) {
    tmpl9.stylesheets.push.apply(tmpl9.stylesheets, inputPassword_default);
  }
  if (empty_scoped_default) {
    tmpl9.stylesheets.push.apply(tmpl9.stylesheets, empty_scoped_default);
  }
  freezeTemplate(tmpl9);

  // myedd-app/modules/c/inputPassword/inputPassword.js
  var RULES = [{
    id: "length",
    label: "Use 8 to 72 characters",
    test: (v) => v.length >= 8 && v.length <= 72
  }, {
    id: "letter",
    label: "Use uppercase and lowercase letters",
    test: (v) => /[a-z]/.test(v) && /[A-Z]/.test(v)
  }, {
    id: "number",
    label: "Use a number",
    test: (v) => /[0-9]/.test(v)
  }, {
    id: "sym",
    label: "Use a symbol (such as !@#$)",
    test: (v) => /[^A-Za-z0-9]/.test(v)
  }];
  var InputPassword = class extends LightningElement {
    constructor(...args) {
      super(...args);
      this.name = void 0;
      this.label = void 0;
      this.id = void 0;
      this.placeholder = "";
      this.required = false;
      this.maxLength = 72;
      this.validateSet = false;
      this.alertText = "";
      this.shown = false;
      this.current = "";
    }
    get value() {
      const el = this.template.querySelector("input");
      return el ? el.value : "";
    }
    set value(v) {
      const el = this.template.querySelector("input");
      if (el) el.value = v;
    }
    get visibility() {
      return this.shown ? "Hide" : "Show";
    }
    get toggleIconClass() {
      return this.shown ? "ca-gov-icon-eye-slash set-icon" : "ca-gov-icon-eye set-icon";
    }
    get errorClass() {
      return "edd-alert-text text-danger" + (this.alertText ? "" : " d-none");
    }
    get rules() {
      return RULES.map((r) => {
        const pass = this.current.length > 0 && r.test(this.current);
        return {
          id: r.id,
          label: r.label,
          rowClass: "toAddCss d-flex",
          iconClass: this.current.length === 0 ? "ca-gov-icon-circle set-req-icon" : pass ? "ca-gov-icon-check-mark set-req-icon pass" : "ca-gov-icon-close-mark set-req-icon fail",
          iconAria: pass ? "Pass" : "Fail"
        };
      });
    }
    handleChange(e) {
      this.current = e.target.value;
      this.dispatchEvent(new CustomEvent("change", {
        detail: e.target.value
      }));
    }
    toggleVisibility() {
      this.shown = !this.shown;
      const el = this.template.querySelector("input");
      if (el) el.type = this.shown ? "text" : "password";
    }
    handleKeyDown(e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        this.toggleVisibility();
      }
    }
    /*LWC compiler v9.7.1*/
  };
  registerDecorators(InputPassword, {
    publicProps: {
      name: {
        config: 0
      },
      label: {
        config: 0
      },
      id: {
        config: 0
      },
      placeholder: {
        config: 0
      },
      required: {
        config: 0
      },
      maxLength: {
        config: 0
      },
      validateSet: {
        config: 0
      },
      alertText: {
        config: 0
      },
      value: {
        config: 3
      }
    },
    fields: ["shown", "current"]
  });
  var __lwc_component_class_internal9 = registerComponent(InputPassword, {
    tmpl: inputPassword_default2,
    sel: "c-input-password",
    apiVersion: 66
  });
  var inputPassword_default3 = __lwc_component_class_internal9;

  // myedd-app/modules/c/globalFooter/globalFooter.css
  function stylesheet11(token, useActualHostSelector, useNativeDirPseudoclass) {
    var shadowSelector = token ? "[" + token + "]" : "";
    var hostSelector = token ? "[" + token + "-host]" : "";
    var suffixToken = token ? "-" + token : "";
    return [useActualHostSelector ? ":host {" : hostSelector + " {", "--edd-primary-color: #046B99;--edd-default-font-color: #333333;--edd-primary-font-color: #FFFFFF;--edd-default-font-size: 20px;--edd-default-font-family: 'Public Sans', sans-serif;--edd-danger-color: #D24532;--edd-input-focus-color: #9746FF;--edd-secondary-button-color: #555555;--edd-understated-color: #E1F2F7;--edd-success-color: #16872E;--edd-warning-color: #FDB81E;--edd-btn-default-border-color: #555555;--edd-hover-color: #B55E00;--edd-secondary-font-family: 'Bree Serif', sans-serif;--edd-default-letter-spacing: 0.3px;--edd-default-line-height: 30px;--edd-default-line-height-mobile: 30px;}", shadowSelector, "{font-family: var(--edd-default-font-family);font-size: var(--edd-default-font-size);color: var(--edd-default-font-color);line-height: var(--edd-default-line-height);letter-spacing: var(--edd-default-letter-spacing);}.container-fluid", shadowSelector, " {background-color: rgb(255, 255, 255);}.edd-form-information", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .edd-mr-bottom-header", shadowSelector, " {margin-bottom: 30px;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 45px;}.edd-mr-top-bottom", shadowSelector, " {margin-top: 30px !important;margin-bottom: 30px !important;}h1", shadowSelector, ", h2", shadowSelector, ", h3", shadowSelector, ", h4", shadowSelector, ", h5", shadowSelector, ", h6", shadowSelector, ", button", shadowSelector, ", button", shadowSelector, " label", shadowSelector, " {font-family: var(--edd-secondary-font-family);}button", shadowSelector, " label", shadowSelector, " {color: var(--edd-primary-font-color);font-weight: normal;}a", shadowSelector, " {color: var(--edd-primary-color);background-image: linear-gradient(to right, var(--edd-primary-color) 50%, transparent 50%);background-repeat: repeat-x;background-size: 2px 1px;background-position: center bottom 4%;background-origin: padding-box;text-decoration: none !important;}.form-select", shadowSelector, ' {background-image: url("/sfsites/c/resource/ca_icons/caret-down-solid.svg") !important;}.white-background', shadowSelector, " {background-color: rgb(255, 255, 255);}.white-text", shadowSelector, " {color: rgb(255, 255, 255);}.edd-required", shadowSelector, " {color: var(--edd-danger-color);font-weight: bold;font-size: 20px;line-height: unset;}.form-group", shadowSelector, " {margin-bottom: unset;}.left-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0px 0px 28px;}.center-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0px 0px 20px;}.edd-form", shadowSelector, " .edd-link-bottom", shadowSelector, " {padding: 0px 0px 35px;}.edd-body", shadowSelector, " {min-height: 600px;}.required-label", shadowSelector, " {color: var(--edd-danger-color) !important;font-weight: bold;}.slds-form-element__help", shadowSelector, ", .slds-form-element__helper", shadowSelector, ' {--bs-text-opacity: 1;color: rgba(var(--bs-danger-rgb), var(--bs-text-opacity)) !important;font-family: var(--edd-default-font-family) !important;font-size: var(--edd-default-font-size) !important;}input:not([type="checkbox"], [type="radio"])', shadowSelector, ", select", shadowSelector, " {height: 60px;border-radius: 15px;border: 1px solid rgb(136, 136, 136);margin-bottom: 8px;margin-top: 8px;}.form-control:focus", shadowSelector, ", .form-select:focus", shadowSelector, " {box-shadow: unset !important;}input:focus", shadowSelector, ", .edd-input:focus", shadowSelector, " {border: 2px solid rgb(151, 70, 255);outline: unset !important;}.edd-btn:focus", shadowSelector, " {}.edd-password-toggle", shadowSelector, " {float: right;font-size: 20px;cursor: pointer;display: flex;align-items: center;justify-content: unset;position: relative;width: 79px;color: rgb(0, 104, 146);line-height: 18px;}.ca-gov-icon-eye", shadowSelector, '::before {content: "\uE91F";color: rgb(0, 104, 146);font-size: 30px;line-height: 45px;}.ca-gov-icon-eye-slash', shadowSelector, " {color: rgb(0, 104, 146);font-size: 30px;}.card-default", shadowSelector, " {background-color: var(--edd-default-color);}.card-understated", shadowSelector, " {background-color: var(--edd-understated-color);}.card-error", shadowSelector, " {background-color: var(--edd-danger-color);color: white !important;}.card-success", shadowSelector, " {background-color: var(--edd-success-color);color: white !important;}.card-primary", shadowSelector, " {background-color: var(--edd-primary-color);color: white !important;}.card-warning", shadowSelector, " {background-color: var(--edd-warning-color);color: rgb(51, 51, 51) !important;}.card-understated2", shadowSelector, " {background-color: var(--edd-understated-color);}.card-style", shadowSelector, " {min-height: 2.625rem;font-size: 16px;padding-top: 0.5em;}.card-body", shadowSelector, " {font-size: 16px;}.card-default-border", shadowSelector, " {border-color: var(--edd-default-color);}.card-understated-border", shadowSelector, " {border-color: var(--edd-understated-color);}.card-error-border", shadowSelector, " {border-color: var(--edd-danger-color);}.card-success-border", shadowSelector, " {border-color: var(--edd-success-color);}.card-primary-border", shadowSelector, " {border-color: rgb(23, 162, 184);}.card-warning-border", shadowSelector, " {border-color: var(--edd-warning-color);}.card-understated2-border", shadowSelector, " {border-color: var(--edd-understated-color);}.padding-after-icon", shadowSelector, " {padding-right: 0.5rem;}.edd-btn", shadowSelector, " {border-radius: 15px;min-height: 60px;padding: 15px 22px;}.edd-btn", shadowSelector, ", .edd-btn-large", shadowSelector, " {width: 100%;font-size: 21px;}.btn:focus", shadowSelector, " {border-width: medium;border-style: none;border-color: currentcolor;border-image: none;}.edd-btn-primary", shadowSelector, " {color: var(--edd-primary-font-color);background-color: var(--edd-primary-color);border: 1px solid var(--edd-primary-color);}.edd-btn-primary:hover", shadowSelector, " {color: rgb(255, 255, 255);background-color: rgb(3, 83, 118);border: 1px solid rgb(3, 83, 118);}.edd-btn-secondary", shadowSelector, " {color: var(--edd-secondary-button-color);background-color: whitesmoke;border: 1px solid var(--edd-secondary-button-color);}.edd-btn-secondary:hover", shadowSelector, " {color: rgb(2, 55, 78);background-color: rgb(255, 255, 255);border: 1px solid rgb(0, 0, 0);}button", shadowSelector, " .edd-icon", shadowSelector, " {color: rgb(255, 255, 255);padding-right: 13px;font-size: 30px !important;}.valid", shadowSelector, ", .valid", shadowSelector, " i", shadowSelector, ", .valid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-success-color);}.invalid", shadowSelector, ", .invalid", shadowSelector, " i", shadowSelector, ", .invalid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-danger-color);}@media only screen and (min-width: 300px) {.left-div-form", shadowSelector, " {margin: 31px 0px 50px;}.bottom-footer", shadowSelector, " {text-align: center;}}@media only screen and (max-width: 400px) {.edd-btn", shadowSelector, " label", shadowSelector, " {word-break: break-word;}}@media only screen and (min-width: 768px) {.left-div-form", shadowSelector, " {margin: 42px 0px 50px;}.edd-btn", shadowSelector, " {min-width: 8.125rem;width: auto;}.edd-btn-large", shadowSelector, " {min-height: 44px;height: auto;min-width: 220px;width: auto;}.bottom-footer", shadowSelector, " {text-align: start;}.help-links", shadowSelector, " li", shadowSelector, " {padding-right: 30px;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-right: 1rem !important;margin-bottom: 0.5rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-left: 1rem !important;margin-bottom: 0.5rem !important;}}@media only screen and (min-width: 1200px) {.button-style", shadowSelector, " {width: 30%;}.left-div-form", shadowSelector, " {margin: 40px 0px 50px;}.w-max-content", shadowSelector, " {width: max-content;}}@media only screen and (min-width: 1440px) {.button-style", shadowSelector, " {width: 30%;}.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 9.5em !important;}.left-div-form", shadowSelector, " {margin: 40px 0px 50px;}ul.navbar-nav", shadowSelector, " li", shadowSelector, " {padding: 0em 2em;}.nav-icon", shadowSelector, " {font-size: 32px;}}@media screen and (max-width: 1680px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 8.4em !important;}}@media screen and (max-width: 1440px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 5.5em !important;}}@media screen and (max-width: 1366px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 4.5em !important;}}@media screen and (max-width: 1280px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 1em !important;}}@media screen and (max-width: 768px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0px 28px !important;}.help-links", shadowSelector, " {text-align: center;}.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, '::after {content: "|";padding: 5px;color: rgb(255, 255, 255);}.btn-row', shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 35px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 25px;}}@media screen and (min-width: 769px) {.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 45px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .language-link-div.edd-mr-bottom", shadowSelector, " {margin-bottom: 26px;}}@media only screen and (width: 768px) {.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, '::after {content: "";}}.message-header', shadowSelector, " {font-size: 28.8px;}.message-body", shadowSelector, " {line-height: 40px;letter-spacing: 0.3px;}.edd-input-error", shadowSelector, " {box-sizing: border-box;border: 2px solid var(--edd-danger-color) !important;}@media only screen and (width: 768px) {", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 18px !important;}}", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 20px !important;--lwc-heightInput: 60px !important;--slds-c-input-radius-border: 15px !important;--slds-c-input-color-border: #888888 !important;--lwc-colorBorderError: var(--edd-danger-color) !important;}", useActualHostSelector ? ":host .selectQuestion-combo" : hostSelector + " .selectQuestion-combo", shadowSelector, " {--slds-c-input-shadow: unset !important;}.icon-bgcolor", shadowSelector, " {background-color: rgb(218, 165, 32);}.iconspace", shadowSelector, " {padding-right: 5px;}.pt-30", shadowSelector, " {padding-top: 30px;}.ft-inherit", shadowSelector, " {font-size: inherit;line-height: inherit;letter-spacing: inherit;}h1", shadowSelector, " {font-size: 36px;line-height: 44px;letter-spacing: 0.3px;}.help-text", shadowSelector, ", .intro-text", shadowSelector, ", .help-text", shadowSelector, shadowSelector, " > , .intro-text", shadowSelector, shadowSelector, " > {font-size: 24px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ", .body-text", shadowSelector, ", .body-text", shadowSelector, shadowSelector, " > {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}button", shadowSelector, ", button", shadowSelector, " label", shadowSelector, " {font-size: 21px;line-height: 26px;letter-spacing: 0.7px;}.req-text", shadowSelector, ", .req-text", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}@media only screen and (max-width: 769px) {h1", shadowSelector, " {font-size: 32px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ", .help-text", shadowSelector, ", .intro-text", shadowSelector, ", .body-text", shadowSelector, ", .help-text", shadowSelector, shadowSelector, " > , .intro-text", shadowSelector, shadowSelector, " > , .body-text", shadowSelector, shadowSelector, " > {font-size: 20px;line-height: 30px;letter-spacing: 0.1px;}.edd-grp-btn-bottom", shadowSelector, " {margin-bottom: 1rem;}}.form-control-label", shadowSelector, " {line-height: 30px;}.text-danger", shadowSelector, " {color: rgb(210, 69, 50) !important;line-height: 24px;}.skip-link", shadowSelector, " {position: absolute;top: -2px;z-index: 9999;font-size: 15px;margin-left: 10px;background: rgb(255, 251, 251);border-bottom-right-radius: 5px;padding: 0px 8px;transform: translate(-50%, -100%);clip: unset;border-bottom-left-radius: 5px;left: 50% !important;}.skip-link:focus", shadowSelector, " {transform: translate(-50%, 0%);}.skip-link:hover", shadowSelector, " {color: var(--edd-default-font-color);text-decoration: underline !important;}h1:focus-visible", shadowSelector, " {outline: unset;}.main-content", shadowSelector, ' {min-height: unset;}[type="checkbox"]:not(:checked)', shadowSelector, ', [type="checkbox"]:checked', shadowSelector, ' {position: absolute;left: -9999px;}[type="checkbox"]:not(:checked)', shadowSelector, " + label", shadowSelector, ', [type="checkbox"]:checked', shadowSelector, " + label", shadowSelector, ' {display: inline-block;margin-left: 0.5rem;}[type="checkbox"]:not(:checked)', shadowSelector, " + label", shadowSelector, '::before, [type="checkbox"]:checked', shadowSelector, " + label", shadowSelector, '::before {content: "";position: absolute;left: 0px;top: 7px;width: 25px;height: 25px;border: 2px solid rgb(136, 136, 136);background: rgb(255, 255, 255);border-radius: 2px;box-shadow: rgba(0, 0, 0, 0.1) 0px 1px 3px inset;}[type="checkbox"]:not(:checked)', shadowSelector, " + label", shadowSelector, '::after, [type="checkbox"]:checked', shadowSelector, " + label", shadowSelector, '::after {content: "";position: absolute;top: 9px;left: 8px;font-size: 20px;line-height: 1.2;color: rgb(0, 112, 210);transition: 0.2s;font-weight: bold;height: 15px;width: 9px;border-bottom: 4px solid rgb(0, 112, 210);border-right: 4px solid rgb(0, 112, 210);transform: rotate(45deg) !important;}[type="checkbox"]:not(:checked)', shadowSelector, " + label", shadowSelector, '::after {opacity: 0;transform: scale(0);}[type="checkbox"]:checked', shadowSelector, " + label", shadowSelector, '::after {opacity: 1;transform: scale(1);}[type="checkbox"]:disabled:not(:checked)', shadowSelector, " + label", shadowSelector, '::before, [type="checkbox"]:disabled:checked', shadowSelector, " + label", shadowSelector, '::before {box-shadow: none;border-color: rgb(136, 136, 136);background-color: rgb(221, 221, 221);}[type="checkbox"]:disabled:checked', shadowSelector, " + label", shadowSelector, '::after {color: rgb(153, 153, 153);}[type="checkbox"]:disabled', shadowSelector, " + label", shadowSelector, " {color: rgb(170, 170, 170);}.noBottomMargin", shadowSelector, " {margin-bottom: 0px !important;}", shadowSelector, '{font-family: "Source Sans Pro", sans-serif;font-size: 16px;line-height: 17px;}footer', shadowSelector, " {font-size: 16px;}.bottom-footer", shadowSelector, " {background-color: rgb(239, 239, 239);color: rgb(51, 51, 51);}.social-icons", shadowSelector, " li", shadowSelector, " a", shadowSelector, " {font-size: 25px;}.social-icons", shadowSelector, " li", shadowSelector, " {padding: 7px;}footer", shadowSelector, " ul", shadowSelector, " li", shadowSelector, " {list-style: none;display: inline;}.top-footer", shadowSelector, " ul", shadowSelector, " li", shadowSelector, " a", shadowSelector, ", .mobile-help-links", shadowSelector, " p", shadowSelector, " a", shadowSelector, " {text-decoration: none;color: rgb(255, 255, 255);background-image: none;transition: 0.25s;}.top-footer", shadowSelector, " ul", shadowSelector, " li", shadowSelector, " a", shadowSelector, " span", shadowSelector, " {text-decoration: none;color: rgb(255, 255, 255);font-size: 25px;}.top-footer", shadowSelector, " {background-color: rgb(34, 34, 34);color: rgb(255, 255, 255);}.desktop", shadowSelector, " .help-links", shadowSelector, " li", shadowSelector, " a:hover", shadowSelector, " {color: var(--edd-warning-color);text-decoration: underline !important;}.desktop", shadowSelector, " .help-links", shadowSelector, " li", shadowSelector, " a:focus", shadowSelector, ", .mobile-help-links", shadowSelector, " li", shadowSelector, " a:focus", shadowSelector, ", .mobile-help-links", shadowSelector, " p", shadowSelector, " a:focus", shadowSelector, " {outline: -webkit-focus-ring-color auto 5px;color: var(--edd-warning-color) !important;text-decoration: underline !important;transition: unset !important;}.mobile-help-links", shadowSelector, " li", shadowSelector, " a:hover", shadowSelector, ", .mobile-help-links", shadowSelector, " p", shadowSelector, " a:hover", shadowSelector, " {outline: unset !important;color: var(--edd-warning-color) !important;text-decoration: underline !important;}@media only screen and (max-width: 769px) {", shadowSelector, "{}.d-inline-block", shadowSelector, " {line-height: 32px;}}"].join("");
  }
  var globalFooter_default = [stylesheet11];

  // myedd-app/modules/c/globalFooter/globalFooter.html
  var $fragment18 = parseFragment`<footer${3}><div class="top-footer p-3${0}"${2}><div class="container${0}"${2}><div class="row${0}"${2}><div class="d-flex desktop justify-content-between align-items-center${0}"${2}><ul class="px-0 help-links mb-0 text-sm-center d-none d-sm-none d-md-inline${0}"${2}><li${3}><a href="javascript:void(0)"${3}>${"t8"}</a></li><li${3}><a href="javascript:void(0)"${3}>${"t11"}</a></li><li${3}><a href="javascript:void(0)"${3}>${"t14"}</a></li><li${3}><a href="javascript:void(0)"${3}>${"t17"}</a></li></ul><ul class="social-icons mb-0 d-none${0}"${2}><li${3}><a href="javascript:void(0)"${3}><span class="ca-gov-icon-facebook${0}" aria-hidden="true"${2}></span><span class="visually-hidden${0}"${2}>Facebook</span></a></li><li${3}><a href="javascript:void(0)"${3}><span class="ca-gov-icon-twitter${0}" aria-hidden="true"${2}></span><span class="visually-hidden${0}"${2}>Twitter</span></a></li><li${3}><a href="javascript:void(0)"${3}><span class="ca-gov-icon-linkedin${0}" aria-hidden="true"${2}></span><span class="visually-hidden${0}"${2}>Linkedin</span></a></li><li${3}><a href="javascript:void(0)"${3}><span class="ca-gov-icon-instagram${0}" aria-hidden="true"${2}></span><span class="visually-hidden${0}"${2}>Instagram</span></a></li><li${3}><a href="javascript:void(0)"${3}><span class="ca-gov-icon-youtube${0}" aria-hidden="true"${2}></span><span class="visually-hidden${0}"${2}>Youtube</span></a></li></ul></div><div class="mobile-help-links d-md-none d-lg-none${0}"${2}><p class="text-center mb-2${0}"${2}><a href="javascript:void(0)"${3}>${"t47"}</a></p><ul class="help-links mb-0 text-sm-center${0}"${2}><li class="d-inline-block${0}"${2}><a href="javascript:void(0)"${3}>${"t51"}</a></li><li class="d-inline-block${0}"${2}><a href="javascript:void(0)"${3}>${"t54"}</a></li><li class="d-inline-block${0}"${2}><a href="javascript:void(0)"${3}>${"t57"}</a></li></ul></div></div></div></div><div class="bottom-footer p-3${0}"${2}><div class="container${0}"${2}><span${3}>${"t61"}</span></div></div></footer>`;
  function tmpl10($api, $cmp, $slotset, $ctx) {
    const { b: api_bind, d: api_dynamic_text, sp: api_static_part, st: api_static_fragment } = $api;
    const { _m0, _m1, _m2, _m3, _m4, _m5, _m6, _m7 } = $ctx;
    return [api_static_fragment($fragment18, 1, [api_static_part(7, {
      on: _m0 || ($ctx._m0 = {
        "click": api_bind($cmp.contactEDD)
      })
    }, null), api_static_part(8, null, api_dynamic_text($cmp.label.Contact_EDD)), api_static_part(10, {
      on: _m1 || ($ctx._m1 = {
        "click": api_bind($cmp.conditions)
      })
    }, null), api_static_part(11, null, api_dynamic_text($cmp.label.Conditions_of_Use)), api_static_part(13, {
      on: _m2 || ($ctx._m2 = {
        "click": api_bind($cmp.privacy)
      })
    }, null), api_static_part(14, null, api_dynamic_text($cmp.label.Privacy_Policy)), api_static_part(16, {
      on: _m3 || ($ctx._m3 = {
        "click": api_bind($cmp.accessibility)
      })
    }, null), api_static_part(17, null, api_dynamic_text($cmp.label.Accessibility)), api_static_part(46, {
      on: _m4 || ($ctx._m4 = {
        "click": api_bind($cmp.contactEDD)
      })
    }, null), api_static_part(47, null, api_dynamic_text($cmp.label.Contact_EDD)), api_static_part(50, {
      on: _m5 || ($ctx._m5 = {
        "click": api_bind($cmp.privacy)
      })
    }, null), api_static_part(51, null, api_dynamic_text($cmp.label.Privacy_Policy)), api_static_part(53, {
      on: _m6 || ($ctx._m6 = {
        "click": api_bind($cmp.conditions)
      })
    }, null), api_static_part(54, null, api_dynamic_text($cmp.label.Conditions_of_Use)), api_static_part(56, {
      on: _m7 || ($ctx._m7 = {
        "click": api_bind($cmp.accessibility)
      })
    }, null), api_static_part(57, null, api_dynamic_text($cmp.label.Accessibility)), api_static_part(61, null, api_dynamic_text($cmp.label.copyright))])];
  }
  var globalFooter_default2 = registerTemplate(tmpl10);
  tmpl10.stylesheets = [];
  tmpl10.stylesheetToken = "lwc-1s7ala18p6c";
  if (globalFooter_default) {
    tmpl10.stylesheets.push.apply(tmpl10.stylesheets, globalFooter_default);
  }
  if (empty_scoped_default) {
    tmpl10.stylesheets.push.apply(tmpl10.stylesheets, empty_scoped_default);
  }
  freezeTemplate(tmpl10);

  // myedd-app/modules/c/globalFooter/globalFooter.js
  var GlobalFooter = class extends LightningElement {
    constructor(...args) {
      super(...args);
      this.label = labels_default;
      this.showModalPopup = false;
    }
    nav(url) {
      window.location.assign(url);
    }
    contactEDD(e) {
      e.preventDefault();
      this.nav("/myedd/static/info/contact");
    }
    conditions(e) {
      e.preventDefault();
      this.nav("/myedd/static/info/conditions");
    }
    privacy(e) {
      e.preventDefault();
      this.nav("/myedd/static/info/privacy");
    }
    accessibility(e) {
      e.preventDefault();
      this.nav("/myedd/static/info/accessibility");
    }
    /*LWC compiler v9.7.1*/
  };
  registerDecorators(GlobalFooter, {
    fields: ["label", "showModalPopup"]
  });
  var __lwc_component_class_internal10 = registerComponent(GlobalFooter, {
    tmpl: globalFooter_default2,
    sel: "c-global-footer",
    apiVersion: 66
  });
  var globalFooter_default3 = __lwc_component_class_internal10;

  // myedd-app/modules/c/scpLogin/scpLogin.html
  var $fragment19 = parseFragment`<div aria-live="assertive" role="status" class="slds-assistive-text${0}" data-id="srAnnouncer"${2}></div>`;
  var $fragment26 = parseFragment`<a href="javascript:void(0)" class="skip-link${0}"${2}>${"t1"}</a>`;
  var $fragment36 = parseFragment`<div class="col col-lg-6 col-content left-section d-none d-lg-block${0}"${2}><div${3}><div class="edd-form-information${0}"${2}><div class="login-image-container${0}"${2}><img class="loginleftimg${0}"${"a4:src"} alt${2}><img class="swoosh${0}"${"a5:src"} alt${2}><div class="login-text-overlay${0}"${2}><div class="message-container${0}"${2}><div class="welcome-message-container${0}"${2}><h1 class="comp-header${0}" data-id="skip-content"${2}>${"t10"}</h1></div><div class="body-message-container${0}"${2}><p class="help-text edd-mr-bottom white-font${0}"${2}>${"t13"}</p></div></div></div></div></div></div></div>`;
  var $fragment42 = parseFragment`<h1 class="comp-header d-lg-none d-md-block d-sm-block${0}" data-id="skip-content"${2}>${"t1"}</h1>`;
  var $fragment5 = parseFragment`<p class="help-text edd-mr-bottom d-lg-none d-md-block d-none${0}"${2}>${"t1"}</p>`;
  var $fragment6 = parseFragment`<h2 class="login-title d-lg-block d-md-block d-none${0}"${2}>${"t1"}</h2>`;
  var $fragment7 = parseFragment`<p class="help-text edd-mr-bottom d-md-none${0}"${2}>${"t1"}</p>`;
  var $fragment8 = parseFragment`<h2 class="login-title d-md-none${0}"${2}>${"t1"}</h2>`;
  var $fragment9 = parseFragment`<a href="javascript:void(0)" class="language-link forget-pwd${0}"${2}>${"t1"}</a>`;
  var $fragment10 = parseFragment`<div class="form-element edd-mr-bottom${0}"${2}><button type="submit" class="edd-btn edd-btn-primary${0}"${2}>${"t2"}</button></div>`;
  var $fragment11 = parseFragment`<p class="text-size${0}"${2}>${"t1"}</p>`;
  var $fragment122 = parseFragment`<div class="form-element${0}"${2}><button class="edd-btn edd-btn-secondary${0}"${2}>${"t2"}</button></div>`;
  var $fragment132 = parseFragment`<div class="illustration-height${0}"${2}></div>`;
  var $fragment142 = parseFragment`<div class="mobile-image-container d-block d-md-block d-lg-none${0}"${2}><img class="loginleftimg-sm d-block d-md-block d-lg-none${0}"${"a1:src"} alt${2}><img class="swoosh-sm d-block d-md-block d-lg-none${0}"${"a2:src"} alt${2}></div>`;
  var stc09 = {
    classMap: {
      "container": true
    },
    key: 6
  };
  var stc16 = {
    classMap: {
      "row": true,
      "justify-content-md-center": true,
      "edd-body": true
    },
    key: 7
  };
  var stc23 = {
    classMap: {
      "col": true,
      "col-lg-6": true,
      "col-sm-12": true,
      "col-md-12": true,
      "col-content": true,
      "right-section": true
    },
    key: 10
  };
  var stc33 = {
    key: 15
  };
  var stc43 = {
    classMap: {
      "edd-form-information": true,
      "error-info-desktop": true
    },
    key: 18
  };
  var stc53 = {
    classMap: {
      "edd-mr-top-bottom": true
    },
    attrs: {
      "data-id": "errorCard"
    },
    key: 19
  };
  var stc63 = {
    classMap: {
      "edd-mr-top-bottom": true
    },
    attrs: {
      "data-id": "successCard"
    },
    key: 21
  };
  var stc7 = {
    classMap: {
      "edd-mr-top-bottom": true
    },
    attrs: {
      "data-id": "alreadyRegCard"
    },
    key: 23
  };
  var stc8 = {
    classMap: {
      "edd-form": true
    },
    key: 29
  };
  var stc9 = {
    classMap: {
      "form-element": true,
      "edd-mr-bottom": true
    },
    key: 30
  };
  var stc10 = {
    "data-comp": "email-input"
  };
  var stc11 = {
    classMap: {
      "form-element": true,
      "edd-mr-bottom": true
    },
    key: 32
  };
  var stc122 = {
    "data-comp": "password-input"
  };
  function tmpl11($api, $cmp, $slotset, $ctx) {
    const { st: api_static_fragment, b: api_bind, d: api_dynamic_text, sp: api_static_part, c: api_custom_element, ncls: api_normalize_class_name, h: api_element, gid: api_scoped_id } = $api;
    const { _m0, _m1, _m2, _m3, _m4, _m5, _m6, _m7 } = $ctx;
    return [api_static_fragment($fragment19, 1), api_static_fragment($fragment26, 3, [api_static_part(0, {
      on: _m1 || ($ctx._m1 = {
        "click": api_bind($cmp.handleSkipLink)
      })
    }, null), api_static_part(1, null, api_dynamic_text($cmp.label.Skip_To_Main))]), api_custom_element("c-global-header", globalHeader_default3, {
      key: 4,
      on: _m2 || ($ctx._m2 = {
        "trackmodal": api_bind($cmp.handleModal)
      })
    }), api_element("div", {
      className: api_normalize_class_name($cmp.loginBgClass),
      key: 5
    }, [api_element("div", stc09, [api_element("div", stc16, [$cmp.showLogin ? api_static_fragment($fragment36, 9, [api_static_part(4, {
      attrs: {
        "src": $cmp.loginleftimg
      }
    }, null), api_static_part(5, {
      attrs: {
        "src": $cmp.whiteSwoosh
      }
    }, null), api_static_part(10, null, api_dynamic_text($cmp.label.Benefits_Portal)), api_static_part(13, null, api_dynamic_text($cmp.label.Welcome_Message))]) : null, $cmp.showLogin ? api_element("div", stc23, [api_static_fragment($fragment42, 12, [api_static_part(1, null, api_dynamic_text($cmp.label.Benefits_Portal))]), api_static_fragment($fragment5, 14, [api_static_part(1, null, api_dynamic_text($cmp.label.Welcome_Message))]), api_element("div", stc33, [api_static_fragment($fragment6, 17, [api_static_part(1, null, api_dynamic_text($cmp.label.Login))]), api_element("div", stc43, [$cmp.showError ? api_element("div", stc53, [api_custom_element("c-card", card_default3, {
      props: {
        "type": $cmp.cardType,
        "header": $cmp.cardHeader,
        "body": $cmp.cardBody
      },
      key: 20
    })]) : null, $cmp.showSuccess ? api_element("div", stc63, [api_custom_element("c-card", card_default3, {
      props: {
        "type": "success",
        "header": $cmp.successHeader,
        "body": $cmp.successMsg
      },
      key: 22
    })]) : null, $cmp.showAlreadyRegister ? api_element("div", stc7, [api_custom_element("c-card", card_default3, {
      props: {
        "type": "warning",
        "header": $cmp.alreadyRegHeader,
        "body": $cmp.alreadyRegMsg
      },
      key: 24
    })]) : null]), api_static_fragment($fragment7, 26, [api_static_part(1, null, api_dynamic_text($cmp.label.Welcome_Message))]), api_static_fragment($fragment8, 28, [api_static_part(1, null, api_dynamic_text($cmp.label.Login))]), api_element("div", stc8, [api_element("div", stc9, [api_custom_element("c-input-email", inputEmail_default3, {
      attrs: stc10,
      props: {
        "name": "email",
        "label": $cmp.label.Email,
        "id": api_scoped_id("email-input"),
        "required": $cmp.booleanFalse
      },
      key: 31
    })]), api_element("div", stc11, [api_custom_element("c-input-password", inputPassword_default3, {
      attrs: stc122,
      props: {
        "name": "Login password",
        "label": $cmp.label.Password,
        "id": api_scoped_id("password-input")
      },
      key: 33
    }), api_static_fragment($fragment9, 35, [api_static_part(0, {
      on: _m4 || ($ctx._m4 = {
        "click": api_bind($cmp.handleForgotPassword)
      })
    }, null), api_static_part(1, null, api_dynamic_text($cmp.label.Forgot_your_password))])]), api_static_fragment($fragment10, 37, [api_static_part(1, {
      on: _m5 || ($ctx._m5 = {
        "click": api_bind($cmp.handleLogin)
      })
    }, null), api_static_part(2, null, api_dynamic_text($cmp.label.Login))]), api_static_fragment($fragment11, 39, [api_static_part(1, null, api_dynamic_text($cmp.label.Don_t_have_an_account))]), api_static_fragment($fragment122, 41, [api_static_part(1, {
      on: _m6 || ($ctx._m6 = {
        "click": api_bind($cmp.handleCreateAccount)
      })
    }, null), api_static_part(2, null, api_dynamic_text($cmp.label.Create_Account))]), api_static_fragment($fragment132, 43)])])]) : null])]), $cmp.showLogin ? api_static_fragment($fragment142, 45, [api_static_part(1, {
      attrs: {
        "src": $cmp.loginleftimg
      }
    }, null), api_static_part(2, {
      attrs: {
        "src": $cmp.whiteSwoosh
      }
    }, null)]) : null]), api_custom_element("c-global-footer", globalFooter_default3, {
      key: 46,
      on: _m7 || ($ctx._m7 = {
        "trackmodal": api_bind($cmp.handleModal)
      })
    })];
  }
  var scpLogin_default2 = registerTemplate(tmpl11);
  tmpl11.stylesheets = [];
  tmpl11.stylesheetToken = "lwc-115mr80lka4";
  if (scpLogin_default) {
    tmpl11.stylesheets.push.apply(tmpl11.stylesheets, scpLogin_default);
  }
  if (empty_scoped_default) {
    tmpl11.stylesheets.push.apply(tmpl11.stylesheets, empty_scoped_default);
  }
  freezeTemplate(tmpl11);

  // myedd-app/modules/c/api/api.js
  async function call(method, params) {
    const res = await fetch("/myedd/apex/" + method, {
      method: "POST",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify(params || {}),
      credentials: "same-origin"
    });
    if (!res.ok) throw new Error("apex " + method + " -> " + res.status);
    return res.json();
  }
  var dologin = (p) => call("SelfRegistration.dologin", p);

  // myedd-app/modules/c/scpLogin/scpLogin.js
  var ScpLogin = class extends LightningElement {
    constructor(...args) {
      super(...args);
      this.label = labels_default;
      this.loginBgClass = "login-bg";
      this.loginleftimg = "/myedd/static/img/login-left.svg";
      this.whiteSwoosh = "/myedd/static/img/swoosh.svg";
      this.booleanFalse = false;
      this.showLogin = true;
      this.showError = false;
      this.showSuccess = false;
      this.showAlreadyRegister = false;
      this.showSystemMaintenance = false;
      this.cardType = "error";
      this.cardHeader = "";
      this.cardBody = "";
      this.successHeader = "";
      this.successMsg = "";
      this.alreadyRegHeader = "";
      this.alreadyRegMsg = "";
    }
    connectedCallback() {
      const p = new URLSearchParams(window.location.search);
      const notice = p.get("notice");
      if (notice === "confirmed") {
        this.cardType = "success";
        this.successHeader = "Email Confirmed";
        this.successMsg = "Your email address is confirmed. You can now log in to myEDD.";
        this.showSuccess = true;
      } else if (notice === "already") {
        this.cardType = "warning";
        this.alreadyRegHeader = "Email Already Confirmed";
        this.alreadyRegMsg = "Your email address is already confirmed. You can log in to myEDD.";
        this.showAlreadyRegister = true;
      } else if (notice === "expired") {
        this.cardType = "warning";
        this.alreadyRegHeader = "Your Information Was Not Saved";
        this.alreadyRegMsg = "Your confirmation email expired. Your information was not saved. You will need to create your account again.";
        this.showAlreadyRegister = true;
      }
    }
    handleSkipLink(e) {
      e.preventDefault();
      const h1 = this.template.querySelector('h1[data-id="skip-content"]');
      const main = this.template.querySelector(".main-content, .right-section");
      if (main) main.scrollIntoView({
        behavior: "smooth"
      });
      if (h1) h1.focus();
    }
    handleModal() {
    }
    async handleLogin(e) {
      if (e) e.preventDefault();
      this.showError = false;
      const emailEl = this.template.querySelector("c-input-email");
      const pwdEl = this.template.querySelector("c-input-password");
      const email = emailEl ? emailEl.value : "";
      const pwd = pwdEl ? pwdEl.value : "";
      emailEl.alertText = email ? "" : this.label.Email_Required;
      pwdEl.alertText = pwd ? "" : this.label.Password_Required;
      if (!email || !pwd) return;
      let r;
      try {
        r = await dologin({
          username: email,
          password: pwd
        });
      } catch (err) {
        this.showCard("error", this.label.Login_Failed_Header, this.label.Invalid_Login_Error_Note);
        return;
      }
      if (r.status === "SUCCESS") {
        window.location.assign(r.redirectUrl || "/myedd/s/scpmfachallenge");
        return;
      }
      if (r.status === "LOCKED") {
        window.location.assign("/myedd/s/scpaccountlocked");
        return;
      }
      this.showCard("error", this.label.Login_Failed_Header, this.label.Invalid_Login_Error_Note);
    }
    showCard(type, header, body) {
      this.showSuccess = false;
      this.showAlreadyRegister = false;
      this.cardType = type;
      this.cardHeader = header;
      this.cardBody = body;
      this.showError = true;
      requestAnimationFrame(() => {
        const card = this.template.querySelector('[data-id="errorCard"]');
        if (card) card.scrollIntoView({
          behavior: "smooth",
          block: "center"
        });
      });
    }
    handleForgotPassword(e) {
      e.preventDefault();
      window.location.assign("/myedd/s/scpforgotpassword");
    }
    handleCreateAccount(e) {
      if (e) e.preventDefault();
      window.location.assign("/myedd/s/scpregistration");
    }
    /*LWC compiler v9.7.1*/
  };
  registerDecorators(ScpLogin, {
    fields: ["label", "loginBgClass", "loginleftimg", "whiteSwoosh", "booleanFalse", "showLogin", "showError", "showSuccess", "showAlreadyRegister", "showSystemMaintenance", "cardType", "cardHeader", "cardBody", "successHeader", "successMsg", "alreadyRegHeader", "alreadyRegMsg"]
  });
  var __lwc_component_class_internal11 = registerComponent(ScpLogin, {
    tmpl: scpLogin_default2,
    sel: "c-scp-login",
    apiVersion: 66
  });
  var scpLogin_default3 = __lwc_component_class_internal11;

  // myedd-app/entry.js
  var ROOTS = {
    "c-scp-login": scpLogin_default3
  };
  function boot() {
    const cfg = window.__MYEDD || {};
    const tag = cfg.root || "c-scp-login";
    const Ctor = ROOTS[tag];
    if (!Ctor) throw new Error("unknown myedd root " + tag);
    const el = createElement(tag, { is: Ctor });
    const mount2 = document.getElementById("app") || document.body;
    mount2.appendChild(el);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
