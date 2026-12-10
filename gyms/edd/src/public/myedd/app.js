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
    for (const stylesheet24 of stylesheets) {
      if (!isArray$1(stylesheet24)) {
        list.push(stylesheet24);
      } else {
        list.push(...flattenStylesheets(stylesheet24));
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
      let stylesheet24 = stylesheets[i2];
      if (isArray$1(stylesheet24)) {
        ArrayPush$1.apply(content, evaluateStylesheetsContent(stylesheet24, stylesheetToken, vm));
      } else {
        if (false) {
          checkVersionMismatch(stylesheet24, "stylesheet");
          stylesheet24 = getStyleOrSwappedStyle(stylesheet24);
        }
        const isScopedCss = isTrue(stylesheet24[KEY__SCOPED_CSS]);
        const isNativeOnlyCss = isTrue(stylesheet24[KEY__NATIVE_ONLY_CSS]);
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
          cssContent = stylesheet24(scopeToken, useActualHostSelector, useNativeDirPseudoclass);
        }
        if (false) {
          linkStylesheetToCssContentInDevMode(stylesheet24, cssContent);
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
        const stylesheet24 = stylesheets[i2];
        insertStylesheet2(stylesheet24, void 0, getOrCreateAbortSignal(stylesheet24));
      }
    } else if (vm.hydrated) {
      return ArrayMap.call(stylesheets, createInlineStyleVNode);
    } else {
      const root = getNearestNativeShadowComponent(vm);
      const target = isNull(root) ? void 0 : root.shadowRoot;
      for (let i2 = 0; i2 < stylesheets.length; i2++) {
        const stylesheet24 = stylesheets[i2];
        insertStylesheet2(stylesheet24, target, getOrCreateAbortSignal(stylesheet24));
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
  function warnOnStylesheetFunctionMutation(stylesheet24) {
    for (const prop of STYLESHEET_PROPS) {
      let value = stylesheet24[prop];
      defineProperty(stylesheet24, prop, {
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
      const stylesheet24 = stylesheets[i2];
      if (isArray$1(stylesheet24)) {
        traverseStylesheets(stylesheet24, callback);
      } else {
        callback(stylesheet24);
      }
    }
  }
  function trackMutations(tmpl28) {
    if (!isUndefined$1(tmpl28.stylesheets)) {
      trackStylesheetsMutation(tmpl28.stylesheets);
    }
    for (const prop of TEMPLATE_PROPS) {
      let value = tmpl28[prop];
      defineProperty(tmpl28, prop, {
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
    const originalDescriptor = getOwnPropertyDescriptor$1(tmpl28, "stylesheetTokens");
    defineProperty(tmpl28, "stylesheetTokens", {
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
  function addLegacyStylesheetTokensShim(tmpl28) {
    defineProperty(tmpl28, "stylesheetTokens", {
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
  function freezeTemplate(tmpl28) {
    if (lwcRuntimeFlags.ENABLE_FROZEN_TEMPLATE) {
      freeze(tmpl28);
      if (!isUndefined$1(tmpl28.stylesheets)) {
        deepFreeze(tmpl28.stylesheets);
      }
    } else {
      addLegacyStylesheetTokensShim(tmpl28);
      if (false) {
        trackMutations(tmpl28);
      } else {
        onReportingEnabled(() => {
          trackMutations(tmpl28);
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
    const stylesheet24 = new CSSStyleSheet();
    stylesheet24.replaceSync(content);
    return stylesheet24;
  }
  function insertConstructableStylesheet(content, target, cacheData, signal) {
    const { adoptedStyleSheets } = target;
    const { stylesheet: stylesheet24 } = cacheData;
    adoptedStyleSheets.push(stylesheet24);
    if (false) {
      if (isUndefined$1(signal)) {
        throw new Error("Expected AbortSignal to be defined in dev mode");
      }
      signal.addEventListener("abort", () => {
        adoptedStyleSheets.splice(adoptedStyleSheets.indexOf(stylesheet24), 1);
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
    return [useActualHostSelector ? ":host {" : hostSelector + " {", "--edd-primary-color: #046B99;--edd-default-font-color: #333333;--edd-primary-font-color: #FFFFFF;--edd-default-font-size: 20px;--edd-default-font-family: 'Public Sans', sans-serif;--edd-danger-color: #D24532;--edd-input-focus-color: #9746FF;--edd-secondary-button-color: #555555;--edd-understated-color: #E1F2F7;--edd-success-color: #16872E;--edd-warning-color: #FDB81E;--edd-btn-default-border-color: #555555;--edd-hover-color: #B55E00;--edd-secondary-font-family: 'Bree Serif', sans-serif;--edd-default-letter-spacing: 0.3px;--edd-default-line-height: 30px;--edd-default-line-height-mobile: 30px;}*", shadowSelector, " {font-family: var(--edd-default-font-family);font-size: var(--edd-default-font-size);color: var(--edd-default-font-color);line-height: var(--edd-default-line-height);letter-spacing: var(--edd-default-letter-spacing);}.container-fluid", shadowSelector, " {background-color: #ffffff;}.edd-form-information", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .edd-mr-bottom-header", shadowSelector, " {margin-bottom: 30px;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 45px;}.edd-mr-top-bottom", shadowSelector, " {margin-top: 30px !important;margin-bottom: 30px !important;}h1", shadowSelector, ",h2", shadowSelector, ",h3", shadowSelector, ",h4", shadowSelector, ",h5", shadowSelector, ",h6", shadowSelector, ",button", shadowSelector, ",button", shadowSelector, " label", shadowSelector, " {font-family: var(--edd-secondary-font-family);}button", shadowSelector, " label", shadowSelector, " {color: var(--edd-primary-font-color);font-weight: normal;}a", shadowSelector, " {color: var(--edd-primary-color);background-image: -webkit-linear-gradient(right, var(--edd-primary-color) 50%, transparent 50%);background-image: -moz-linear-gradient(right, var(--edd-primary-color) 50%, transparent 50%);background-image: linear-gradient(to right, var(--edd-primary-color) 50%, transparent 50%);background-repeat: repeat-x;background-size: 2px 1px;background-position: center bottom 4%;background-origin: padding-box;text-decoration: none !important;}.form-select", shadowSelector, " {background-image: url('/sfsites/c/resource/ca_icons/caret-down-solid.svg') !important;}.white-background", shadowSelector, " {background-color: #fff;}.white-text", shadowSelector, " {color: #fff;}.edd-required", shadowSelector, " {color: var(--edd-danger-color);font-weight: bold;font-size: 20px;line-height: unset;}.form-group", shadowSelector, " {margin-bottom: unset;}.left-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0 0 28px;}.center-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0 0 20px;}.edd-form", shadowSelector, " .edd-link-bottom", shadowSelector, " {padding: 0 0 35px;}.edd-body", shadowSelector, " {min-height: 600px;}.required-label", shadowSelector, " {color: var(--edd-danger-color) !important;font-weight: bold;}.slds-form-element__help", shadowSelector, ",.slds-form-element__helper", shadowSelector, " {--bs-text-opacity: 1;color: rgba(var(--bs-danger-rgb), var(--bs-text-opacity)) !important;font-family: var(--edd-default-font-family) !important;font-size: var(--edd-default-font-size) !important;}input:not([type='checkbox'], [type='radio'])", shadowSelector, ",select", shadowSelector, " {height: 60px;border-radius: 15px;border-color: #888888;border: 1px solid #888888;margin-bottom: 8px;margin-top: 8px;}.form-control:focus", shadowSelector, ",.form-select:focus", shadowSelector, " {box-shadow: unset !important;}input:focus", shadowSelector, ",.edd-input:focus", shadowSelector, " {border: 2px solid #9746FF;outline: unset !important;}.edd-btn:focus", shadowSelector, " {}.edd-password-toggle", shadowSelector, " {float: right;font-size: 20px;cursor: pointer;display: flex;align-items: center;justify-content: unset;position: relative;width: 79px;color: #006892;line-height: 18px;}.ca-gov-icon-eye", shadowSelector, ':before {content: "\\e91f";color: #006892;font-size: 30px;line-height: 45px;}.ca-gov-icon-eye-slash', shadowSelector, " {color: #006892;font-size: 30px;}.card-default", shadowSelector, " {background-color: var(--edd-default-color);}.card-understated", shadowSelector, " {background-color: var(--edd-understated-color);}.card-error", shadowSelector, " {background-color: var(--edd-danger-color);color: white !important;}.card-success", shadowSelector, " {background-color: var(--edd-success-color);color: white !important;}.card-primary", shadowSelector, " {background-color: var(--edd-primary-color);color: white !important;}.card-warning", shadowSelector, " {background-color: var(--edd-warning-color);color: #333333 !important;}.card-understated2", shadowSelector, " {background-color: var(--edd-understated-color);}.card-style", shadowSelector, " {min-height: 2.625rem;font-size: 16px;padding-top: 0.5em;}.card-body", shadowSelector, " {font-size: 16px;}.card-default-border", shadowSelector, " {border-color: var(--edd-default-color);}.card-understated-border", shadowSelector, " {border-color: var(--edd-understated-color);}.card-error-border", shadowSelector, " {border-color: var(--edd-danger-color);}.card-success-border", shadowSelector, " {border-color: var(--edd-success-color);}.card-primary-border", shadowSelector, " {border-color: #17A2B8;}.card-warning-border", shadowSelector, " {border-color: var(--edd-warning-color);}.card-understated2-border", shadowSelector, " {border-color: var(--edd-understated-color);}.padding-after-icon", shadowSelector, " {padding-right: 0.5rem;}.edd-btn", shadowSelector, " {border-radius: 15px;min-height: 60px;padding: 15px 22px;}.edd-btn", shadowSelector, ",.edd-btn-large", shadowSelector, " {width: 100%;font-size: 21px;}.btn:focus", shadowSelector, " {border: none;}.edd-btn-primary", shadowSelector, " {color: var(--edd-primary-font-color);background-color: var(--edd-primary-color);border: 1px solid var(--edd-primary-color);}.edd-btn-primary:hover", shadowSelector, " {color: #fff;background-color: #035376;border: 1px solid #035376;}.edd-btn-secondary", shadowSelector, " {color: var(--edd-secondary-button-color);background-color: whitesmoke;border: 1px solid var(--edd-secondary-button-color);}.edd-btn-secondary:hover", shadowSelector, " {color: #02374e;background-color: #fff;border: 1px solid#000;}button", shadowSelector, " .edd-icon", shadowSelector, " {color: #ffff;font-size: 30px !important;padding-right: 13px;}.valid", shadowSelector, ",.valid", shadowSelector, " i", shadowSelector, ",.valid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-success-color);}.invalid", shadowSelector, ",.invalid", shadowSelector, " i", shadowSelector, ",.invalid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-danger-color);}@media only screen and (min-width : 300px) {.left-div-form", shadowSelector, " {margin: 31px 0 50px;}.bottom-footer", shadowSelector, " {text-align: center;}}@media only screen and (max-width : 400px) {.edd-btn", shadowSelector, " label", shadowSelector, " {word-break: break-word;}}@media only screen and (min-width : 768px) {.left-div-form", shadowSelector, " {margin: 42px 0 50px;}.edd-btn", shadowSelector, " {min-width: 8.125rem;width: auto;}.edd-btn-large", shadowSelector, " {min-height: 44px;height: auto;min-width: 220px;width: auto;}.bottom-footer", shadowSelector, " {text-align: start;}.help-links", shadowSelector, " li", shadowSelector, " {padding-right: 30px;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-right: 1rem !important;margin-bottom: 0.5rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-left: 1rem !important;margin-bottom: 0.5rem !important;}}@media only screen and (min-width : 1200px) {.button-style", shadowSelector, " {width: 30%;}.left-div-form", shadowSelector, " {margin: 40px 0 50px;}.w-max-content", shadowSelector, " {width: max-content;}}@media only screen and (min-width : 1440px) {.button-style", shadowSelector, " {width: 30%;}.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 9.5em 0em !important;}.left-div-form", shadowSelector, " {margin: 40px 0 50px;}ul.navbar-nav", shadowSelector, " li", shadowSelector, " {padding: 0em 2em 0em 2em;}.nav-icon", shadowSelector, " {font-size: 32px;}}@media screen and (max-width : 1680px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 8.4em 0em !important;}}@media screen and (max-width : 1440px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 5.5em 0em !important;}}@media screen and (max-width : 1366px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 4.5em 0em !important;}}@media screen and (max-width : 1280px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 1em 0em !important;}}@media screen and (max-width : 768px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0px 28px 0px 28px !important;}.help-links", shadowSelector, " {text-align: center;}.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, "::after {content: '|';padding: 5px;color: #fff;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 35px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 25px;}}@media screen and (min-width : 769px) {.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 45px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .language-link-div.edd-mr-bottom", shadowSelector, " {margin-bottom: 26px;}}@media only screen and (width:768px) {.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, "::after {content: '';}}input", shadowSelector, "::-ms-reveal {display: none;}.message-header", shadowSelector, " {font-size: 28.8px;}.message-body", shadowSelector, " {line-height: 40px;letter-spacing: 0.3px;}.edd-input-error", shadowSelector, " {box-sizing: border-box;border: 2px solid var(--edd-danger-color) !important;}@media only screen and (width:768px) {", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 18px !important;}}", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 20px !important;--lwc-heightInput: 60px !important;--slds-c-input-radius-border: 15px !important;--slds-c-input-color-border: #888888 !important;--lwc-colorBorderError: var(--edd-danger-color) !important;}", useActualHostSelector ? ":host .selectQuestion-combo" : hostSelector + " .selectQuestion-combo", shadowSelector, " {--slds-c-input-shadow: unset !important;}.icon-bgcolor", shadowSelector, " {background-color: #daa520;}.iconspace", shadowSelector, " {padding-right: 5px;}.pt-30", shadowSelector, " {padding-top: 30px;}.ft-inherit", shadowSelector, " {font-size: inherit;line-height: inherit;letter-spacing: inherit;}h1", shadowSelector, " {font-size: 36px;line-height: 44px;letter-spacing: 0.3px;}.help-text", shadowSelector, ",.intro-text", shadowSelector, ",.help-text", shadowSelector, ">*", shadowSelector, ",.intro-text", shadowSelector, ">*", shadowSelector, " {font-size: 24px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ",.body-text", shadowSelector, ",.body-text", shadowSelector, ">*", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}button", shadowSelector, ",button", shadowSelector, " label", shadowSelector, " {font-size: 21px;line-height: 26px;letter-spacing: 0.7px;}.req-text", shadowSelector, ",.req-text", shadowSelector, " *", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}@media only screen and (max-width : 769px) {h1", shadowSelector, " {font-size: 32px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ", .help-text", shadowSelector, ", .intro-text", shadowSelector, ", .body-text", shadowSelector, ", .help-text", shadowSelector, ">*", shadowSelector, ", .intro-text", shadowSelector, ">*", shadowSelector, ", .body-text", shadowSelector, ">*", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.1px;}.edd-grp-btn-bottom", shadowSelector, " {margin-bottom: 1rem;}}.form-control-label", shadowSelector, " {line-height: 30px;}.text-danger", shadowSelector, " {color: #D24532 !important;line-height: 24px;}.skip-link", shadowSelector, " {position: absolute;top: -2px;z-index: 9999;font-size: 15px;margin-left: 10px;background: #fffbfb;border-bottom-right-radius: 5px;padding: 0 8px;left: 50% !important;transform: translate(-50%, -100%);clip: unset;border-bottom-left-radius: 5px;}.skip-link:focus", shadowSelector, " {transform: translate(-50%, 0%);}.skip-link:hover", shadowSelector, " {color: var(--edd-default-font-color);text-decoration: underline !important;}h1:focus-visible", shadowSelector, " {outline: unset;}.main-content", shadowSelector, ' {min-height: unset;}[type="checkbox"]:not(:checked)', shadowSelector, ',[type="checkbox"]:checked', shadowSelector, ' {position: absolute;left: -9999px;}[type="checkbox"]:not(:checked)', shadowSelector, "+label", shadowSelector, ',[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, ' {display: inline-block;margin-left: 0.5rem;}[type="checkbox"]:not(:checked)', shadowSelector, "+label", shadowSelector, ':before,[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, `:before {content: '';position: absolute;left: 0px;top: 7px;width: 25px;height: 25px;border: 2px solid #888888;background: #ffffff;border-radius: 2px;box-shadow: inset 0 1px 3px rgba(0, 0, 0, .1);}[type="checkbox"]:not(:checked)`, shadowSelector, "+label", shadowSelector, ':after,[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, `:after {content: '';position: absolute;top: 9px;left: 8px;font-size: 20px;line-height: 1.2;color: #0070D2;transition: all .2s;font-weight: bold;transform: rotate(45deg) !important;height: 15px;width: 9px;border-bottom: 4px solid #0070D2;border-right: 4px solid #0070D2;}[type="checkbox"]:not(:checked)`, shadowSelector, "+label", shadowSelector, ':after {opacity: 0;transform: scale(0);}[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, ':after {opacity: 1;transform: scale(1);}[type="checkbox"]:disabled:not(:checked)', shadowSelector, "+label", shadowSelector, ':before,[type="checkbox"]:disabled:checked', shadowSelector, "+label", shadowSelector, ':before {box-shadow: none;border-color: #888888;background-color: #dddddd;}[type="checkbox"]:disabled:checked', shadowSelector, "+label", shadowSelector, ':after {color: #999999;}[type="checkbox"]:disabled', shadowSelector, "+label", shadowSelector, " {color: #aaaaaa;}.noBottomMargin", shadowSelector, " {margin-bottom: 0 !important;}", useActualHostSelector ? ":host {" : hostSelector + " {", "display: grid;grid-template-rows: auto 1fr auto;grid-template-columns: 100%;min-height: 100vh;min-height: 100svh;}a", shadowSelector, " {font-size: 20px;}.row", shadowSelector, " {display: flex;gap: 170px;max-width: 1250px;margin: 0 auto;}.col", shadowSelector, " {flex: 1 1 0%;max-width: 600px;min-width: 0;}.left-section", shadowSelector, " {margin-right: 0px !important;padding-right: 0px !important;padding-left: 0px !important;}.right-section", shadowSelector, " {margin-left: 0px !important;padding-left: 0px !important;padding-right: 0px !important;max-width: 480px !important;}.container", shadowSelector, " {padding: 0px 0px 0px 0px !important;margin-bottom: 28px !important;}.forget-pwd", shadowSelector, ",label", shadowSelector, " {margin-bottom: 8px;}p", shadowSelector, " {font-size: 24px;font-family: var(--site-body-font) !important;font-weight: 400;color: #333333;}.white-font", shadowSelector, " {color: #FFFFFF;}.help-text", shadowSelector, " {font-weight: 500;}.right-section", shadowSelector, " p", shadowSelector, " {font-size: 20px;}h1", shadowSelector, " {line-height: 60px;font-family: var(--site-header-font) !important;font-size: 50px;font-weight: 600;margin-bottom: 12px;color: #FFFFFF;}.error-or-email-expired", shadowSelector, " {line-height: 44px;font-family: var(--site-header-font) !important;font-size: 36px;letter-spacing: 0.3px;color: #333333;}h2", shadowSelector, " {padding-top: 36px;font-size: 36px;line-height: 44px;letter-spacing: 0.3px;font-family: var(--site-header-font) !important;margin-bottom: 28px;font-weight: 700;}.login-bg", shadowSelector, " {align-items: center;justify-content: center;background-image: url('/sfsites/c/resource/ca_images/myEDD-BG-2.png');background-size: cover;background: #FFFFFF;}.loginleftimg", shadowSelector, " {--h-wide: 600;--h-narrow: 600;max-width: 600px;width: 100%;object-fit: cover;display: flex;transform: scale(1.35);object-position: center bottom;transform-origin: center bottom;min-height: clamp(\n calc(var(--h-wide) * 1px),\n calc(var(--h-wide) * 1px + (var(--h-narrow) - var(--h-wide)) * (1440px - 100vw) / 255),\n calc(var(--h-narrow) * 1px)\n );}:lang(hy)", shadowSelector, " .loginleftimg", shadowSelector, " {--h-narrow: 1200;--h-wide: 800}:lang(ko)", shadowSelector, " .loginleftimg", shadowSelector, " {--h-wide: 650;--h-narrow: 680}:lang(es)", shadowSelector, " .loginleftimg", shadowSelector, " {--h-wide: 650;--h-narrow: 680}:lang(tl)", shadowSelector, " .loginleftimg", shadowSelector, " {--h-wide: 650;--h-narrow: 750}:lang(vi)", shadowSelector, " .loginleftimg", shadowSelector, " {--h-wide: 650;--h-narrow: 750}.swoosh", shadowSelector, " {position: absolute;bottom: 0;left: 0;width: 100%;height: auto;display: block;pointer-events: none;}.edd-mr-bottom", shadowSelector, " {margin-bottom: 28px;}.edd-btn", shadowSelector, " {border-radius: 15px;padding: 15px 22px;min-width: 196px;height: 60px;font-family: var(--site-body-font) !important;;font-weight: 500;font-size: 20px;line-height: 26px;letter-spacing: 0.7px;}.edd-mr-top", shadowSelector, " {margin-top: 40px;}.login-bg-non", shadowSelector, " {background: #fff;}.forget-pwd", shadowSelector, " {display: inline-block;margin-bottom: 8px;font-family: var(--site-body-font) !important;font-weight: 400;font-size: 20px;line-height: 30px;letter-spacing: 0.3px;color: #046B99;text-decoration-line: underline;}c-card", shadowSelector, " {--card-header-font-family: var(--site-body-font) !important;--card-header-font-weight: 500;--card-header-font-size: 24px;--card-header-font-size-mobile: 22px;--card-header-line-height: 30px;--card-header-letter-spacing: 0.3px;--card-body-font-family: var(--site-body-font) !important;--card-body-font-weight: 400;--card-body-font-size: 20px;--card-body-line-height: 30px;--card-body-letter-spacing: 0.3px;}c-input-email", shadowSelector, " {--input-label-font-family: var(--site-body-font) !important;--input-label-font-weight: 700;--input-label-font-size: 20px;--input-label-line-height: 30px;--input-label-letter-spacing: 0.3px;--input-label-color: #333333;}c-input-password", shadowSelector, " {--input-label-font-family: var(--site-body-font) !important;--input-label-font-weight: 700;--input-label-font-size: 20px;--input-label-line-height: 30px;--input-label-letter-spacing: 0.3px;--input-label-color: #333333;--password-toggle-font-family: var(--site-body-font) !important;--password-toggle-font-weight: 400;--password-toggle-font-size: 20px;--password-toggle-line-height: 18px;--password-toggle-letter-spacing: 0.3px;--password-toggle-color: #006892;--password-icon-color: #006892;--password-icon-size: 35px;--password-icon-line-height: 35px;}.text-size", shadowSelector, " {line-height: 100%;margin-bottom: 10px;}.login-image-container", shadowSelector, " {position: relative;max-width: 600px;height: 100%;overflow: hidden;}.mobile-image-container", shadowSelector, " {position: relative;width: 100%;height: auto;overflow: hidden;}.message-container", shadowSelector, " {width: 100%;height: auto;}.welcome-message-container", shadowSelector, " {width: 100%;height: auto;}.body-message-container", shadowSelector, " {height: auto;margin-top: 24px;}.login-text-overlay", shadowSelector, " {position: absolute;top: 0;left: 0;width: 100%;height: 100%;display: flex;flex-direction: column;justify-content: left;align-items: flex-start;color: #fff;box-sizing: border-box;padding: 36px 28px 352px;}.loginleftimg-sm", shadowSelector, " {min-width: 100% !important;aspect-ratio: 2/1;height: auto;object-fit: cover;object-position: center bottom;transform-origin: center bottom;flex-direction: column;justify-content: flex-end;transform: scale(1.35);}.swoosh-sm", shadowSelector, " {position: absolute;bottom: 0;left: 0;width: 100%;height: auto;display: block;object-fit: cover;object-position: top;pointer-events: none;aspect-ratio: 400/57;}@media only screen and (min-width : 300px) {.left-div-form", shadowSelector, " {margin: 35px 0 50px;}}@media only screen and (min-width: 1024px) {.left-div-form", shadowSelector, ", .right-div-form", shadowSelector, " {margin: 26px 0 50px;}.right-div-form", shadowSelector, " {padding-right: 1%;}}@media only screen and (max-width: 991px) {.col", shadowSelector, " {flex: auto;}.row", shadowSelector, " {gap: 0px !important;column-gap: 0px !important;}.form-element", shadowSelector, " {max-width: 100%;}.illustration-height", shadowSelector, " {margin-top: 16px;margin-bottom: 16px;}h1", shadowSelector, " {line-height: 60px;letter-spacing: 0.3px;margin-bottom: 24px;color: #333333;}.container", shadowSelector, " {padding-top: 36px !important;margin-bottom: 0px !important;flex: 1;}.right-section", shadowSelector, " {max-width: 100% !important;width: 100% !important;}.login-bg", shadowSelector, " {display: flex;flex-direction: column;}.loginleftimg-sm", shadowSelector, " {flex: none;}h2", shadowSelector, " {padding-top: 12.5px;}}@media only screen and (max-width : 768px) {.left-div-form", shadowSelector, " {margin-bottom: 0px;}.edd-form-information", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 27px;}h1", shadowSelector, " {font-size: 36px;line-height: 48px;letter-spacing: 0.3px;margin-bottom: 24px;color: #333333;}.error-or-email-expired", shadowSelector, " {font-size: 32px;line-height: 40px;letter-spacing: 0.3px;}h2", shadowSelector, " {font-size: 32px;line-height: 40px;margin-bottom: 28px;padding-top: 0px;}.error-info-mobile", shadowSelector, " {display: block;}.error-info-desktop", shadowSelector, " {display: block;}.forget-pwd", shadowSelector, " {letter-spacing: 0.3px;}.text-size", shadowSelector, " {line-height: 100%;letter-spacing: 0.3px;}.edd-mr-top-bottom", shadowSelector, " {margin-top: 35px !important;margin-bottom: 35px !important;}.edd-mr-top", shadowSelector, " {margin-top: 0px;}.login-text", shadowSelector, " {font-family : var(--site-header-font) !important;font-weight: 700;font-size: 32px;}}@media only screen and (min-width : 768px) {.error-info-mobile", shadowSelector, " {display: none;}.error-info-desktop", shadowSelector, " {display: block;}.edd-mr-top-bottom", shadowSelector, " {margin-top: 26px !important;margin-bottom: 34px !important;}.login-text", shadowSelector, " {font-family : var(--site-header-font) !important;font-weight: 700;font-size: 36px;}}@media only screen and (min-width : 1270px) {}@media screen and (max-width : 768px) {.container", shadowSelector, " {padding: 36px 28px 28px 28px !important;}.edd-body", shadowSelector, " {max-width: 484px !important;}}@media (max-width: 1199px) {.loginleftimg", shadowSelector, " {transform: scale(1.15);}}"].join("");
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
  var scpTimer_default = void 0;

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
  function stylesheet3(token, useActualHostSelector, useNativeDirPseudoclass) {
    var shadowSelector = token ? "[" + token + "]" : "";
    var hostSelector = token ? "[" + token + "-host]" : "";
    var suffixToken = token ? "-" + token : "";
    return [useActualHostSelector ? ":host {" : hostSelector + " {", "--edd-primary-color: #046B99;--edd-default-font-color: #333333;--edd-primary-font-color: #FFFFFF;--edd-default-font-size: 20px;--edd-default-font-family: 'Public Sans', sans-serif;--edd-danger-color: #D24532;--edd-input-focus-color: #9746FF;--edd-secondary-button-color: #555555;--edd-understated-color: #E1F2F7;--edd-success-color: #16872E;--edd-warning-color: #FDB81E;--edd-btn-default-border-color: #555555;--edd-hover-color: #B55E00;--edd-secondary-font-family: 'Bree Serif', sans-serif;--edd-default-letter-spacing: 0.3px;--edd-default-line-height: 30px;--edd-default-line-height-mobile: 30px;}*", shadowSelector, " {font-family: var(--edd-default-font-family);font-size: var(--edd-default-font-size);color: var(--edd-default-font-color);line-height: var(--edd-default-line-height);letter-spacing: var(--edd-default-letter-spacing);}.container-fluid", shadowSelector, " {background-color: #ffffff;}.edd-form-information", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .edd-mr-bottom-header", shadowSelector, " {margin-bottom: 30px;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 45px;}.edd-mr-top-bottom", shadowSelector, " {margin-top: 30px !important;margin-bottom: 30px !important;}h1", shadowSelector, ",h2", shadowSelector, ",h3", shadowSelector, ",h4", shadowSelector, ",h5", shadowSelector, ",h6", shadowSelector, ",button", shadowSelector, ",button", shadowSelector, " label", shadowSelector, " {font-family: var(--edd-secondary-font-family);}button", shadowSelector, " label", shadowSelector, " {color: var(--edd-primary-font-color);font-weight: normal;}a", shadowSelector, " {color: var(--edd-primary-color);background-image: -webkit-linear-gradient(right, var(--edd-primary-color) 50%, transparent 50%);background-image: -moz-linear-gradient(right, var(--edd-primary-color) 50%, transparent 50%);background-image: linear-gradient(to right, var(--edd-primary-color) 50%, transparent 50%);background-repeat: repeat-x;background-size: 2px 1px;background-position: center bottom 4%;background-origin: padding-box;text-decoration: none !important;}.form-select", shadowSelector, " {background-image: url('/sfsites/c/resource/ca_icons/caret-down-solid.svg') !important;}.white-background", shadowSelector, " {background-color: #fff;}.white-text", shadowSelector, " {color: #fff;}.edd-required", shadowSelector, " {color: var(--edd-danger-color);font-weight: bold;font-size: 20px;line-height: unset;}.form-group", shadowSelector, " {margin-bottom: unset;}.left-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0 0 28px;}.center-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0 0 20px;}.edd-form", shadowSelector, " .edd-link-bottom", shadowSelector, " {padding: 0 0 35px;}.edd-body", shadowSelector, " {min-height: 600px;}.required-label", shadowSelector, " {color: var(--edd-danger-color) !important;font-weight: bold;}.slds-form-element__help", shadowSelector, ",.slds-form-element__helper", shadowSelector, " {--bs-text-opacity: 1;color: rgba(var(--bs-danger-rgb), var(--bs-text-opacity)) !important;font-family: var(--edd-default-font-family) !important;font-size: var(--edd-default-font-size) !important;}input:not([type='checkbox'], [type='radio'])", shadowSelector, ",select", shadowSelector, " {height: 60px;border-radius: 15px;border-color: #888888;border: 1px solid #888888;margin-bottom: 8px;margin-top: 8px;}.form-control:focus", shadowSelector, ",.form-select:focus", shadowSelector, " {box-shadow: unset !important;}input:focus", shadowSelector, ",.edd-input:focus", shadowSelector, " {border: 2px solid #9746FF;outline: unset !important;}.edd-btn:focus", shadowSelector, " {}.edd-password-toggle", shadowSelector, " {float: right;font-size: 20px;cursor: pointer;display: flex;align-items: center;justify-content: unset;position: relative;width: 79px;color: #006892;line-height: 18px;}.ca-gov-icon-eye", shadowSelector, ':before {content: "\\e91f";color: #006892;font-size: 30px;line-height: 45px;}.ca-gov-icon-eye-slash', shadowSelector, " {color: #006892;font-size: 30px;}.card-default", shadowSelector, " {background-color: var(--edd-default-color);}.card-understated", shadowSelector, " {background-color: var(--edd-understated-color);}.card-error", shadowSelector, " {background-color: var(--edd-danger-color);color: white !important;}.card-success", shadowSelector, " {background-color: var(--edd-success-color);color: white !important;}.card-primary", shadowSelector, " {background-color: var(--edd-primary-color);color: white !important;}.card-warning", shadowSelector, " {background-color: var(--edd-warning-color);color: #333333 !important;}.card-understated2", shadowSelector, " {background-color: var(--edd-understated-color);}.card-style", shadowSelector, " {min-height: 2.625rem;font-size: 16px;padding-top: 0.5em;}.card-body", shadowSelector, " {font-size: 16px;}.card-default-border", shadowSelector, " {border-color: var(--edd-default-color);}.card-understated-border", shadowSelector, " {border-color: var(--edd-understated-color);}.card-error-border", shadowSelector, " {border-color: var(--edd-danger-color);}.card-success-border", shadowSelector, " {border-color: var(--edd-success-color);}.card-primary-border", shadowSelector, " {border-color: #17A2B8;}.card-warning-border", shadowSelector, " {border-color: var(--edd-warning-color);}.card-understated2-border", shadowSelector, " {border-color: var(--edd-understated-color);}.padding-after-icon", shadowSelector, " {padding-right: 0.5rem;}.edd-btn", shadowSelector, " {border-radius: 15px;min-height: 60px;padding: 15px 22px;}.edd-btn", shadowSelector, ",.edd-btn-large", shadowSelector, " {width: 100%;font-size: 21px;}.btn:focus", shadowSelector, " {border: none;}.edd-btn-primary", shadowSelector, " {color: var(--edd-primary-font-color);background-color: var(--edd-primary-color);border: 1px solid var(--edd-primary-color);}.edd-btn-primary:hover", shadowSelector, " {color: #fff;background-color: #035376;border: 1px solid #035376;}.edd-btn-secondary", shadowSelector, " {color: var(--edd-secondary-button-color);background-color: whitesmoke;border: 1px solid var(--edd-secondary-button-color);}.edd-btn-secondary:hover", shadowSelector, " {color: #02374e;background-color: #fff;border: 1px solid#000;}button", shadowSelector, " .edd-icon", shadowSelector, " {color: #ffff;font-size: 30px !important;padding-right: 13px;}.valid", shadowSelector, ",.valid", shadowSelector, " i", shadowSelector, ",.valid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-success-color);}.invalid", shadowSelector, ",.invalid", shadowSelector, " i", shadowSelector, ",.invalid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-danger-color);}@media only screen and (min-width : 300px) {.left-div-form", shadowSelector, " {margin: 31px 0 50px;}.bottom-footer", shadowSelector, " {text-align: center;}}@media only screen and (max-width : 400px) {.edd-btn", shadowSelector, " label", shadowSelector, " {word-break: break-word;}}@media only screen and (min-width : 768px) {.left-div-form", shadowSelector, " {margin: 42px 0 50px;}.edd-btn", shadowSelector, " {min-width: 8.125rem;width: auto;}.edd-btn-large", shadowSelector, " {min-height: 44px;height: auto;min-width: 220px;width: auto;}.bottom-footer", shadowSelector, " {text-align: start;}.help-links", shadowSelector, " li", shadowSelector, " {padding-right: 30px;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-right: 1rem !important;margin-bottom: 0.5rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-left: 1rem !important;margin-bottom: 0.5rem !important;}}@media only screen and (min-width : 1200px) {.button-style", shadowSelector, " {width: 30%;}.left-div-form", shadowSelector, " {margin: 40px 0 50px;}.w-max-content", shadowSelector, " {width: max-content;}}@media only screen and (min-width : 1440px) {.button-style", shadowSelector, " {width: 30%;}.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 9.5em 0em !important;}.left-div-form", shadowSelector, " {margin: 40px 0 50px;}ul.navbar-nav", shadowSelector, " li", shadowSelector, " {padding: 0em 2em 0em 2em;}.nav-icon", shadowSelector, " {font-size: 32px;}}@media screen and (max-width : 1680px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 8.4em 0em !important;}}@media screen and (max-width : 1440px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 5.5em 0em !important;}}@media screen and (max-width : 1366px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 4.5em 0em !important;}}@media screen and (max-width : 1280px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 1em 0em !important;}}@media screen and (max-width : 768px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0px 28px 0px 28px !important;}.help-links", shadowSelector, " {text-align: center;}.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, "::after {content: '|';padding: 5px;color: #fff;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 35px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 25px;}}@media screen and (min-width : 769px) {.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 45px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .language-link-div.edd-mr-bottom", shadowSelector, " {margin-bottom: 26px;}}@media only screen and (width:768px) {.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, "::after {content: '';}}input", shadowSelector, "::-ms-reveal {display: none;}.message-header", shadowSelector, " {font-size: 28.8px;}.message-body", shadowSelector, " {line-height: 40px;letter-spacing: 0.3px;}.edd-input-error", shadowSelector, " {box-sizing: border-box;border: 2px solid var(--edd-danger-color) !important;}@media only screen and (width:768px) {", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 18px !important;}}", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 20px !important;--lwc-heightInput: 60px !important;--slds-c-input-radius-border: 15px !important;--slds-c-input-color-border: #888888 !important;--lwc-colorBorderError: var(--edd-danger-color) !important;}", useActualHostSelector ? ":host .selectQuestion-combo" : hostSelector + " .selectQuestion-combo", shadowSelector, " {--slds-c-input-shadow: unset !important;}.icon-bgcolor", shadowSelector, " {background-color: #daa520;}.iconspace", shadowSelector, " {padding-right: 5px;}.pt-30", shadowSelector, " {padding-top: 30px;}.ft-inherit", shadowSelector, " {font-size: inherit;line-height: inherit;letter-spacing: inherit;}h1", shadowSelector, " {font-size: 36px;line-height: 44px;letter-spacing: 0.3px;}.help-text", shadowSelector, ",.intro-text", shadowSelector, ",.help-text", shadowSelector, ">*", shadowSelector, ",.intro-text", shadowSelector, ">*", shadowSelector, " {font-size: 24px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ",.body-text", shadowSelector, ",.body-text", shadowSelector, ">*", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}button", shadowSelector, ",button", shadowSelector, " label", shadowSelector, " {font-size: 21px;line-height: 26px;letter-spacing: 0.7px;}.req-text", shadowSelector, ",.req-text", shadowSelector, " *", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}@media only screen and (max-width : 769px) {h1", shadowSelector, " {font-size: 32px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ", .help-text", shadowSelector, ", .intro-text", shadowSelector, ", .body-text", shadowSelector, ", .help-text", shadowSelector, ">*", shadowSelector, ", .intro-text", shadowSelector, ">*", shadowSelector, ", .body-text", shadowSelector, ">*", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.1px;}.edd-grp-btn-bottom", shadowSelector, " {margin-bottom: 1rem;}}.form-control-label", shadowSelector, " {line-height: 30px;}.text-danger", shadowSelector, " {color: #D24532 !important;line-height: 24px;}.skip-link", shadowSelector, " {position: absolute;top: -2px;z-index: 9999;font-size: 15px;margin-left: 10px;background: #fffbfb;border-bottom-right-radius: 5px;padding: 0 8px;left: 50% !important;transform: translate(-50%, -100%);clip: unset;border-bottom-left-radius: 5px;}.skip-link:focus", shadowSelector, " {transform: translate(-50%, 0%);}.skip-link:hover", shadowSelector, " {color: var(--edd-default-font-color);text-decoration: underline !important;}h1:focus-visible", shadowSelector, " {outline: unset;}.main-content", shadowSelector, ' {min-height: unset;}[type="checkbox"]:not(:checked)', shadowSelector, ',[type="checkbox"]:checked', shadowSelector, ' {position: absolute;left: -9999px;}[type="checkbox"]:not(:checked)', shadowSelector, "+label", shadowSelector, ',[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, ' {display: inline-block;margin-left: 0.5rem;}[type="checkbox"]:not(:checked)', shadowSelector, "+label", shadowSelector, ':before,[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, `:before {content: '';position: absolute;left: 0px;top: 7px;width: 25px;height: 25px;border: 2px solid #888888;background: #ffffff;border-radius: 2px;box-shadow: inset 0 1px 3px rgba(0, 0, 0, .1);}[type="checkbox"]:not(:checked)`, shadowSelector, "+label", shadowSelector, ':after,[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, `:after {content: '';position: absolute;top: 9px;left: 8px;font-size: 20px;line-height: 1.2;color: #0070D2;transition: all .2s;font-weight: bold;transform: rotate(45deg) !important;height: 15px;width: 9px;border-bottom: 4px solid #0070D2;border-right: 4px solid #0070D2;}[type="checkbox"]:not(:checked)`, shadowSelector, "+label", shadowSelector, ':after {opacity: 0;transform: scale(0);}[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, ':after {opacity: 1;transform: scale(1);}[type="checkbox"]:disabled:not(:checked)', shadowSelector, "+label", shadowSelector, ':before,[type="checkbox"]:disabled:checked', shadowSelector, "+label", shadowSelector, ':before {box-shadow: none;border-color: #888888;background-color: #dddddd;}[type="checkbox"]:disabled:checked', shadowSelector, "+label", shadowSelector, ':after {color: #999999;}[type="checkbox"]:disabled', shadowSelector, "+label", shadowSelector, " {color: #aaaaaa;}.noBottomMargin", shadowSelector, " {margin-bottom: 0 !important;}*", shadowSelector, " {font-family: 'Public Sans', sans-serif;font-size: 16px;line-height: 20px;}button.alert-link", shadowSelector, " {font-size: 16px;font-family: 'Public Sans', sans-serif !important;letter-spacing: unset;line-height: unset;background-color: #F5F5F5;width: max-content;}@media screen and (max-width : 768px) {.edd-alert", shadowSelector, " {padding: 1em;justify-content: space-between;}.mobile-alignment", shadowSelector, " {padding: 1em;}.mobile-alignment", shadowSelector, " {display: inline;}.alert-text", shadowSelector, " {display: flex;}.alert-buttons", shadowSelector, " {display: inline;}.alert-link", shadowSelector, " {float: right;}.mobile-close-button", shadowSelector, " {display: flex;flex-direction: column;align-items: flex-end;}.edd-alert", shadowSelector, " .container", shadowSelector, " {margin: 0;padding: 0;}}@media screen and (min-width : 768px) {.edd-alert", shadowSelector, " {padding: 1em 0em 1em 2em;}.alert-text", shadowSelector, " {width: 80%;display: flex;}.alert-buttons", shadowSelector, " {display: flex;position: relative;float: right;margin-bottom: 0;height: fit-content;padding-left: 3em;}.alert-close", shadowSelector, " {margin-left: 2em;}.container", shadowSelector, " {padding-left: 0;}}.alert-link", shadowSelector, " {border-radius: 5px;border-width: thin;}.alert-close", shadowSelector, ",.alert-close", shadowSelector, " span", shadowSelector, " {font-size: 20px;}.alert-success", shadowSelector, " {color: #123303;}.alert-success", shadowSelector, " {background-color: #d4edda;border: solid #c3e6cb;}.alert-success", shadowSelector, " hr", shadowSelector, " {border-top-color: #b1dfbb;}.alert-success", shadowSelector, " .alert-link", shadowSelector, " {color: #0b2e13;}.alert-info", shadowSelector, " {color: #042f45;}.alert-info", shadowSelector, " {background-color: #d1ecf1;border: solid #bee5eb;}.alert-info", shadowSelector, " hr", shadowSelector, " {border-top-color: #abdde5;}.alert-info", shadowSelector, " .alert-link", shadowSelector, " {color: #062c33;}.ca-gov-icon-close-mark:hover", shadowSelector, " {font-weight: bold;}.alert-warning", shadowSelector, " {color: #321e00;}.alert-warning", shadowSelector, " {background-color: #fff3cd;border: solid #fff3cd;}.alert-warning", shadowSelector, " hr", shadowSelector, " {border-top-color: #fff3cd;}.alert-warning", shadowSelector, " .alert-link", shadowSelector, " {color: #533f03;}.alert-danger", shadowSelector, " {color: #721c24;}.alert-danger", shadowSelector, " {background-color: #f8d7da;border: solid #f5c6cb;}.alert-danger", shadowSelector, " hr", shadowSelector, " {border-top-color: #f1b0b7;}.alert-danger", shadowSelector, " .alert-link", shadowSelector, " {color: #491217;}.alert-severe", shadowSelector, " {color: #000000;}.alert-severe", shadowSelector, " {background-color: #FDB81E;border: solid #FDB81E;}.alert-severe", shadowSelector, " hr", shadowSelector, " {border-top-color: #FDB81E;}.alert-severe", shadowSelector, " .alert-link", shadowSelector, " {color: #491217;}.borderalert", shadowSelector, " {border-bottom: 1px solid #000000;}a", shadowSelector, " {background-image: none;}@media screen and (min-width : 1440px) {.alert-buttons", shadowSelector, " {left: 7%;}}@media (max-width: 769px) {.container", shadowSelector, " {max-width: 769px;}}"].join("");
  }
  var alertBanner_default = [stylesheet3];

  // myedd-app/modules/c/appModal/appModal.css
  function stylesheet4(token, useActualHostSelector, useNativeDirPseudoclass) {
    var shadowSelector = token ? "[" + token + "]" : "";
    var hostSelector = token ? "[" + token + "-host]" : "";
    var suffixToken = token ? "-" + token : "";
    return [useActualHostSelector ? ":host {" : hostSelector + " {", "--edd-primary-color: #046B99;--edd-default-font-color: #333333;--edd-primary-font-color: #FFFFFF;--edd-default-font-size: 20px;--edd-default-font-family: 'Public Sans', sans-serif;--edd-danger-color: #D24532;--edd-input-focus-color: #9746FF;--edd-secondary-button-color: #555555;--edd-understated-color: #E1F2F7;--edd-success-color: #16872E;--edd-warning-color: #FDB81E;--edd-btn-default-border-color: #555555;--edd-hover-color: #B55E00;--edd-secondary-font-family: 'Bree Serif', sans-serif;--edd-default-letter-spacing: 0.3px;--edd-default-line-height: 30px;--edd-default-line-height-mobile: 30px;}*", shadowSelector, " {font-family: var(--edd-default-font-family);font-size: var(--edd-default-font-size);color: var(--edd-default-font-color);line-height: var(--edd-default-line-height);letter-spacing: var(--edd-default-letter-spacing);}.container-fluid", shadowSelector, " {background-color: #ffffff;}.edd-form-information", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .edd-mr-bottom-header", shadowSelector, " {margin-bottom: 30px;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 45px;}.edd-mr-top-bottom", shadowSelector, " {margin-top: 30px !important;margin-bottom: 30px !important;}h1", shadowSelector, ",h2", shadowSelector, ",h3", shadowSelector, ",h4", shadowSelector, ",h5", shadowSelector, ",h6", shadowSelector, ",button", shadowSelector, ",button", shadowSelector, " label", shadowSelector, " {font-family: var(--edd-secondary-font-family);}button", shadowSelector, " label", shadowSelector, " {color: var(--edd-primary-font-color);font-weight: normal;}a", shadowSelector, " {color: var(--edd-primary-color);background-image: -webkit-linear-gradient(right, var(--edd-primary-color) 50%, transparent 50%);background-image: -moz-linear-gradient(right, var(--edd-primary-color) 50%, transparent 50%);background-image: linear-gradient(to right, var(--edd-primary-color) 50%, transparent 50%);background-repeat: repeat-x;background-size: 2px 1px;background-position: center bottom 4%;background-origin: padding-box;text-decoration: none !important;}.form-select", shadowSelector, " {background-image: url('/sfsites/c/resource/ca_icons/caret-down-solid.svg') !important;}.white-background", shadowSelector, " {background-color: #fff;}.white-text", shadowSelector, " {color: #fff;}.edd-required", shadowSelector, " {color: var(--edd-danger-color);font-weight: bold;font-size: 20px;line-height: unset;}.form-group", shadowSelector, " {margin-bottom: unset;}.left-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0 0 28px;}.center-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0 0 20px;}.edd-form", shadowSelector, " .edd-link-bottom", shadowSelector, " {padding: 0 0 35px;}.edd-body", shadowSelector, " {min-height: 600px;}.required-label", shadowSelector, " {color: var(--edd-danger-color) !important;font-weight: bold;}.slds-form-element__help", shadowSelector, ",.slds-form-element__helper", shadowSelector, " {--bs-text-opacity: 1;color: rgba(var(--bs-danger-rgb), var(--bs-text-opacity)) !important;font-family: var(--edd-default-font-family) !important;font-size: var(--edd-default-font-size) !important;}input:not([type='checkbox'], [type='radio'])", shadowSelector, ",select", shadowSelector, " {height: 60px;border-radius: 15px;border-color: #888888;border: 1px solid #888888;margin-bottom: 8px;margin-top: 8px;}.form-control:focus", shadowSelector, ",.form-select:focus", shadowSelector, " {box-shadow: unset !important;}input:focus", shadowSelector, ",.edd-input:focus", shadowSelector, " {border: 2px solid #9746FF;outline: unset !important;}.edd-btn:focus", shadowSelector, " {}.edd-password-toggle", shadowSelector, " {float: right;font-size: 20px;cursor: pointer;display: flex;align-items: center;justify-content: unset;position: relative;width: 79px;color: #006892;line-height: 18px;}.ca-gov-icon-eye", shadowSelector, ':before {content: "\\e91f";color: #006892;font-size: 30px;line-height: 45px;}.ca-gov-icon-eye-slash', shadowSelector, " {color: #006892;font-size: 30px;}.card-default", shadowSelector, " {background-color: var(--edd-default-color);}.card-understated", shadowSelector, " {background-color: var(--edd-understated-color);}.card-error", shadowSelector, " {background-color: var(--edd-danger-color);color: white !important;}.card-success", shadowSelector, " {background-color: var(--edd-success-color);color: white !important;}.card-primary", shadowSelector, " {background-color: var(--edd-primary-color);color: white !important;}.card-warning", shadowSelector, " {background-color: var(--edd-warning-color);color: #333333 !important;}.card-understated2", shadowSelector, " {background-color: var(--edd-understated-color);}.card-style", shadowSelector, " {min-height: 2.625rem;font-size: 16px;padding-top: 0.5em;}.card-body", shadowSelector, " {font-size: 16px;}.card-default-border", shadowSelector, " {border-color: var(--edd-default-color);}.card-understated-border", shadowSelector, " {border-color: var(--edd-understated-color);}.card-error-border", shadowSelector, " {border-color: var(--edd-danger-color);}.card-success-border", shadowSelector, " {border-color: var(--edd-success-color);}.card-primary-border", shadowSelector, " {border-color: #17A2B8;}.card-warning-border", shadowSelector, " {border-color: var(--edd-warning-color);}.card-understated2-border", shadowSelector, " {border-color: var(--edd-understated-color);}.padding-after-icon", shadowSelector, " {padding-right: 0.5rem;}.edd-btn", shadowSelector, " {border-radius: 15px;min-height: 60px;padding: 15px 22px;}.edd-btn", shadowSelector, ",.edd-btn-large", shadowSelector, " {width: 100%;font-size: 21px;}.btn:focus", shadowSelector, " {border: none;}.edd-btn-primary", shadowSelector, " {color: var(--edd-primary-font-color);background-color: var(--edd-primary-color);border: 1px solid var(--edd-primary-color);}.edd-btn-primary:hover", shadowSelector, " {color: #fff;background-color: #035376;border: 1px solid #035376;}.edd-btn-secondary", shadowSelector, " {color: var(--edd-secondary-button-color);background-color: whitesmoke;border: 1px solid var(--edd-secondary-button-color);}.edd-btn-secondary:hover", shadowSelector, " {color: #02374e;background-color: #fff;border: 1px solid#000;}button", shadowSelector, " .edd-icon", shadowSelector, " {color: #ffff;font-size: 30px !important;padding-right: 13px;}.valid", shadowSelector, ",.valid", shadowSelector, " i", shadowSelector, ",.valid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-success-color);}.invalid", shadowSelector, ",.invalid", shadowSelector, " i", shadowSelector, ",.invalid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-danger-color);}@media only screen and (min-width : 300px) {.left-div-form", shadowSelector, " {margin: 31px 0 50px;}.bottom-footer", shadowSelector, " {text-align: center;}}@media only screen and (max-width : 400px) {.edd-btn", shadowSelector, " label", shadowSelector, " {word-break: break-word;}}@media only screen and (min-width : 768px) {.left-div-form", shadowSelector, " {margin: 42px 0 50px;}.edd-btn", shadowSelector, " {min-width: 8.125rem;width: auto;}.edd-btn-large", shadowSelector, " {min-height: 44px;height: auto;min-width: 220px;width: auto;}.bottom-footer", shadowSelector, " {text-align: start;}.help-links", shadowSelector, " li", shadowSelector, " {padding-right: 30px;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-right: 1rem !important;margin-bottom: 0.5rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-left: 1rem !important;margin-bottom: 0.5rem !important;}}@media only screen and (min-width : 1200px) {.button-style", shadowSelector, " {width: 30%;}.left-div-form", shadowSelector, " {margin: 40px 0 50px;}.w-max-content", shadowSelector, " {width: max-content;}}@media only screen and (min-width : 1440px) {.button-style", shadowSelector, " {width: 30%;}.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 9.5em 0em !important;}.left-div-form", shadowSelector, " {margin: 40px 0 50px;}ul.navbar-nav", shadowSelector, " li", shadowSelector, " {padding: 0em 2em 0em 2em;}.nav-icon", shadowSelector, " {font-size: 32px;}}@media screen and (max-width : 1680px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 8.4em 0em !important;}}@media screen and (max-width : 1440px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 5.5em 0em !important;}}@media screen and (max-width : 1366px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 4.5em 0em !important;}}@media screen and (max-width : 1280px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 1em 0em !important;}}@media screen and (max-width : 768px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0px 28px 0px 28px !important;}.help-links", shadowSelector, " {text-align: center;}.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, "::after {content: '|';padding: 5px;color: #fff;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 35px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 25px;}}@media screen and (min-width : 769px) {.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 45px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .language-link-div.edd-mr-bottom", shadowSelector, " {margin-bottom: 26px;}}@media only screen and (width:768px) {.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, "::after {content: '';}}input", shadowSelector, "::-ms-reveal {display: none;}.message-header", shadowSelector, " {font-size: 28.8px;}.message-body", shadowSelector, " {line-height: 40px;letter-spacing: 0.3px;}.edd-input-error", shadowSelector, " {box-sizing: border-box;border: 2px solid var(--edd-danger-color) !important;}@media only screen and (width:768px) {", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 18px !important;}}", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 20px !important;--lwc-heightInput: 60px !important;--slds-c-input-radius-border: 15px !important;--slds-c-input-color-border: #888888 !important;--lwc-colorBorderError: var(--edd-danger-color) !important;}", useActualHostSelector ? ":host .selectQuestion-combo" : hostSelector + " .selectQuestion-combo", shadowSelector, " {--slds-c-input-shadow: unset !important;}.icon-bgcolor", shadowSelector, " {background-color: #daa520;}.iconspace", shadowSelector, " {padding-right: 5px;}.pt-30", shadowSelector, " {padding-top: 30px;}.ft-inherit", shadowSelector, " {font-size: inherit;line-height: inherit;letter-spacing: inherit;}h1", shadowSelector, " {font-size: 36px;line-height: 44px;letter-spacing: 0.3px;}.help-text", shadowSelector, ",.intro-text", shadowSelector, ",.help-text", shadowSelector, ">*", shadowSelector, ",.intro-text", shadowSelector, ">*", shadowSelector, " {font-size: 24px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ",.body-text", shadowSelector, ",.body-text", shadowSelector, ">*", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}button", shadowSelector, ",button", shadowSelector, " label", shadowSelector, " {font-size: 21px;line-height: 26px;letter-spacing: 0.7px;}.req-text", shadowSelector, ",.req-text", shadowSelector, " *", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}@media only screen and (max-width : 769px) {h1", shadowSelector, " {font-size: 32px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ", .help-text", shadowSelector, ", .intro-text", shadowSelector, ", .body-text", shadowSelector, ", .help-text", shadowSelector, ">*", shadowSelector, ", .intro-text", shadowSelector, ">*", shadowSelector, ", .body-text", shadowSelector, ">*", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.1px;}.edd-grp-btn-bottom", shadowSelector, " {margin-bottom: 1rem;}}.form-control-label", shadowSelector, " {line-height: 30px;}.text-danger", shadowSelector, " {color: #D24532 !important;line-height: 24px;}.skip-link", shadowSelector, " {position: absolute;top: -2px;z-index: 9999;font-size: 15px;margin-left: 10px;background: #fffbfb;border-bottom-right-radius: 5px;padding: 0 8px;left: 50% !important;transform: translate(-50%, -100%);clip: unset;border-bottom-left-radius: 5px;}.skip-link:focus", shadowSelector, " {transform: translate(-50%, 0%);}.skip-link:hover", shadowSelector, " {color: var(--edd-default-font-color);text-decoration: underline !important;}h1:focus-visible", shadowSelector, " {outline: unset;}.main-content", shadowSelector, ' {min-height: unset;}[type="checkbox"]:not(:checked)', shadowSelector, ',[type="checkbox"]:checked', shadowSelector, ' {position: absolute;left: -9999px;}[type="checkbox"]:not(:checked)', shadowSelector, "+label", shadowSelector, ',[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, ' {display: inline-block;margin-left: 0.5rem;}[type="checkbox"]:not(:checked)', shadowSelector, "+label", shadowSelector, ':before,[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, `:before {content: '';position: absolute;left: 0px;top: 7px;width: 25px;height: 25px;border: 2px solid #888888;background: #ffffff;border-radius: 2px;box-shadow: inset 0 1px 3px rgba(0, 0, 0, .1);}[type="checkbox"]:not(:checked)`, shadowSelector, "+label", shadowSelector, ':after,[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, `:after {content: '';position: absolute;top: 9px;left: 8px;font-size: 20px;line-height: 1.2;color: #0070D2;transition: all .2s;font-weight: bold;transform: rotate(45deg) !important;height: 15px;width: 9px;border-bottom: 4px solid #0070D2;border-right: 4px solid #0070D2;}[type="checkbox"]:not(:checked)`, shadowSelector, "+label", shadowSelector, ':after {opacity: 0;transform: scale(0);}[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, ':after {opacity: 1;transform: scale(1);}[type="checkbox"]:disabled:not(:checked)', shadowSelector, "+label", shadowSelector, ':before,[type="checkbox"]:disabled:checked', shadowSelector, "+label", shadowSelector, ':before {box-shadow: none;border-color: #888888;background-color: #dddddd;}[type="checkbox"]:disabled:checked', shadowSelector, "+label", shadowSelector, ':after {color: #999999;}[type="checkbox"]:disabled', shadowSelector, "+label", shadowSelector, " {color: #aaaaaa;}.noBottomMargin", shadowSelector, " {margin-bottom: 0 !important;}.custom-margin-top-right", shadowSelector, " {margin-top: 3.3rem;margin-right: 1rem;}.text-style", shadowSelector, " {font-size: 24px;font-weight: 400;}.header-size", shadowSelector, " {font-size: 24px !important;}h2", shadowSelector, " {font-family: 'Public Sans' !important;font-weight: bolder !important;font-size: 24px !important;line-height: 30px !important;letter-spacing: 0.3px !important;}p", shadowSelector, " {font-family: 'Public Sans' !important;font-size: 20px !important;line-height: 30px !important;letter-spacing: 0.3px !important;}@media only screen and (min-width : 275px) and (max-width : 400px) {h2", shadowSelector, " {font-family: 'Public Sans' !important;font-weight: bolder !important;font-size: 22px !important;line-height: 28px !important;letter-spacing: 0.3px !important;}}@media only screen and (max-width : 768px) {h2", shadowSelector, " {font-family: 'Public Sans' !important;font-weight: bolder !important;font-size: 22px !important;line-height: 28px !important;letter-spacing: 0.3px !important;text-align: left;padding-right: 30px;}p", shadowSelector, " {font-family: 'Public Sans' !important;font-size: 20px !important;line-height: 30px !important;letter-spacing: 0.1px !important;}.header-size", shadowSelector, " {font-size: 22px !important;}}@media only screen and (width : 768px) {h2", shadowSelector, " {margin-left: 0px !important;}}@media only screen and (min-width : 768px) {}.icon-style", shadowSelector, " {--sds-c-icon-color-foreground-default: #333333;}@media (min-width: 48em) {.slds-modal_small", shadowSelector, " .slds-modal__container", shadowSelector, " {width: 60%;max-width: 42.0625rem;min-width: 40rem;}}@media only screen and (max-width: 768px) {.slds-modal-container-margin", shadowSelector, " {margin: 0 28px;}}.slds-left-alignment", shadowSelector, " {text-align: left;margin-right: 1rem;}"].join("");
  }
  var appModal_default = [stylesheet4];

  // myedd-app/modules/lightning/icon/icon.css
  var icon_default = void 0;

  // myedd-app/modules/lightning/primitiveIcon/primitiveIcon.css
  function stylesheet5(token, useActualHostSelector, useNativeDirPseudoclass) {
    var shadowSelector = token ? "[" + token + "]" : "";
    var hostSelector = token ? "[" + token + "-host]" : "";
    var suffixToken = token ? "-" + token : "";
    return ".private-dt-sort-icon" + shadowSelector + " {display: inline-block;}";
  }
  var primitiveIcon_default = [stylesheet5];

  // myedd-app/modules/lightning/primitiveIcon/primitiveIcon.html
  var $fragment1 = parseFragment`<svg focusable="false" aria-hidden="true" viewBox="0 0 520 520" part="icon"${"a0:data-key"}${"c0"}${2}><g${3}><path${"a2:d"}${3}/></g></svg>`;
  function tmpl2($api, $cmp, $slotset, $ctx) {
    const { ncls: api_normalize_class_name, sp: api_static_part, st: api_static_fragment } = $api;
    return [api_static_fragment($fragment1, 1, [api_static_part(0, {
      className: api_normalize_class_name($cmp.svgClass),
      attrs: {
        "data-key": $cmp.glyph
      }
    }, null), api_static_part(2, {
      attrs: {
        "d": $cmp.path
      }
    }, null)])];
  }
  var primitiveIcon_default2 = registerTemplate(tmpl2);
  tmpl2.stylesheets = [];
  tmpl2.stylesheetToken = "lwc-25f9lgh55ct";
  if (primitiveIcon_default) {
    tmpl2.stylesheets.push.apply(tmpl2.stylesheets, primitiveIcon_default);
  }
  if (empty_scoped_default) {
    tmpl2.stylesheets.push.apply(tmpl2.stylesheets, empty_scoped_default);
  }
  freezeTemplate(tmpl2);

  // myedd-app/modules/lightning/primitiveIcon/primitiveIcon.js
  var PATHS = {
    down: "M83 140h354c10 0 17 13 9 22L273 374c-6 8-19 8-25 0L73 162c-7-9-1-22 10-22",
    close: "M310 254l130-131c6-6 6-15 0-21l-20-21c-6-6-15-6-21 0L268 212a10 10 0 01-14 0L123 80c-6-6-15-6-21 0l-21 21c-6 6-6 15 0 21l131 131c4 4 4 10 0 14L80 399c-6 6-6 15 0 21l21 21c6 6 15 6 21 0l131-131a10 10 0 0114 0l131 131c6 6 15 6 21 0l21-21c6-6 6-15 0-21L310 268a10 10 0 010-14z"
  };
  var PrimitiveIcon = class extends LightningElement {
    constructor(...args) {
      super(...args);
      this.glyph = "";
      this._size = "medium";
      this._variant = "";
    }
    get size() {
      return this._size;
    }
    set size(value) {
      this._size = value || "medium";
      this.setAttribute("size", this._size);
    }
    get variant() {
      return this._variant;
    }
    set variant(value) {
      this._variant = value || "";
      this.setAttribute("variant", this._variant);
    }
    get path() {
      return PATHS[this.glyph] || "";
    }
    get svgClass() {
      return `slds-icon slds-icon-text-default slds-icon_${this._size}`;
    }
    /*LWC compiler v9.7.1*/
  };
  registerDecorators(PrimitiveIcon, {
    publicProps: {
      glyph: {
        config: 0
      },
      size: {
        config: 3
      },
      variant: {
        config: 3
      }
    },
    fields: ["_size", "_variant"]
  });
  var __lwc_component_class_internal2 = registerComponent(PrimitiveIcon, {
    tmpl: primitiveIcon_default2,
    sel: "lightning-primitive-icon",
    apiVersion: 66
  });
  var primitiveIcon_default3 = __lwc_component_class_internal2;

  // myedd-app/modules/lightning/icon/icon.html
  var stc02 = {
    attrs: {
      "part": "boundary"
    },
    key: 0
  };
  var stc1 = {
    "exportparts": "icon"
  };
  function tmpl3($api, $cmp, $slotset, $ctx) {
    const { c: api_custom_element, h: api_element } = $api;
    return [api_element("span", stc02, [api_custom_element("lightning-primitive-icon", primitiveIcon_default3, {
      attrs: stc1,
      props: {
        "size": $cmp.size,
        "variant": $cmp.variant,
        "glyph": $cmp.glyph
      },
      key: 1
    })])];
  }
  var icon_default2 = registerTemplate(tmpl3);
  tmpl3.stylesheets = [];
  tmpl3.stylesheetToken = "lwc-4897l11qtae";
  if (icon_default) {
    tmpl3.stylesheets.push.apply(tmpl3.stylesheets, icon_default);
  }
  if (empty_scoped_default) {
    tmpl3.stylesheets.push.apply(tmpl3.stylesheets, empty_scoped_default);
  }
  freezeTemplate(tmpl3);

  // myedd-app/modules/lightning/icon/icon.js
  var BOUNDARY_STYLE = "--sds-c-icon-color-background: var(--slds-c-icon-color-background, transparent)";
  var Icon = class extends LightningElement {
    constructor(...args) {
      super(...args);
      this._iconName = "";
      this.size = "medium";
      this.variant = "";
    }
    get iconName() {
      return this._iconName;
    }
    set iconName(value) {
      this._iconName = value || "";
      this.setAttribute("icon-name", this._iconName);
    }
    connectedCallback() {
      const [category, name] = this._iconName.split(":");
      if (category && name) this.classList.add(`slds-icon-${category}-${name}`);
      this.classList.add("slds-icon_container");
    }
    // The boundary's style is written as an attribute so it reads exactly as the
    // live one does; a template style would be re-serialised by the browser.
    renderedCallback() {
      const boundary = this.template.querySelector("span");
      if (boundary && !boundary.hasAttribute("style")) boundary.setAttribute("style", BOUNDARY_STYLE);
    }
    get glyph() {
      return this._iconName.split(":")[1] || "";
    }
    /*LWC compiler v9.7.1*/
  };
  registerDecorators(Icon, {
    publicProps: {
      size: {
        config: 0
      },
      variant: {
        config: 0
      },
      iconName: {
        config: 3
      }
    },
    fields: ["_iconName"]
  });
  var __lwc_component_class_internal3 = registerComponent(Icon, {
    tmpl: icon_default2,
    sel: "lightning-icon",
    apiVersion: 66
  });
  var icon_default3 = __lwc_component_class_internal3;

  // myedd-app/modules/lightning/formattedRichText/formattedRichText.css
  var formattedRichText_default = void 0;

  // myedd-app/modules/lightning/formattedRichText/formattedRichText.html
  var stc03 = {
    attrs: {
      "part": "formatted-rich-text"
    },
    context: {
      lwc: {
        dom: "manual"
      }
    },
    key: 0
  };
  function tmpl4($api, $cmp, $slotset, $ctx) {
    const { h: api_element } = $api;
    return [api_element("span", stc03)];
  }
  var formattedRichText_default2 = registerTemplate(tmpl4);
  tmpl4.stylesheets = [];
  tmpl4.stylesheetToken = "lwc-4nfn2rc40ch";
  if (formattedRichText_default) {
    tmpl4.stylesheets.push.apply(tmpl4.stylesheets, formattedRichText_default);
  }
  if (empty_scoped_default) {
    tmpl4.stylesheets.push.apply(tmpl4.stylesheets, empty_scoped_default);
  }
  freezeTemplate(tmpl4);

  // myedd-app/modules/lightning/formattedRichText/formattedRichText.js
  var FormattedRichText = class extends LightningElement {
    constructor(...args) {
      super(...args);
      this._value = "";
      this.disableLinkify = false;
    }
    get value() {
      return this._value;
    }
    set value(v) {
      this._value = v == null ? "" : String(v);
      this.paint();
    }
    connectedCallback() {
      this.classList.add("slds-rich-text-editor__output");
    }
    renderedCallback() {
      this.paint();
    }
    paint() {
      const box = this.template.querySelector("span");
      if (box && box.innerHTML !== this._value) box.innerHTML = this._value;
    }
    /*LWC compiler v9.7.1*/
  };
  registerDecorators(FormattedRichText, {
    publicProps: {
      disableLinkify: {
        config: 0
      },
      value: {
        config: 3
      }
    },
    fields: ["_value"]
  });
  var __lwc_component_class_internal4 = registerComponent(FormattedRichText, {
    tmpl: formattedRichText_default2,
    sel: "lightning-formatted-rich-text",
    apiVersion: 66
  });
  var formattedRichText_default3 = __lwc_component_class_internal4;

  // myedd-app/modules/c/appModal/appModal.html
  var $fragment12 = parseFragment`<span class="slds-assistive-text${0}"${2}>Close</span>`;
  var $fragment2 = parseFragment`<div class="slds-backdrop slds-backdrop_open${0}"${2}></div>`;
  var stc04 = {
    classMap: {
      "slds-is-absolute": true
    },
    key: 0
  };
  var stc12 = {
    classMap: {
      "slds-modal-container-margin": true,
      "slds-modal__container": true,
      "slds-clearfix": true
    },
    key: 2
  };
  var stc2 = {
    "slds-button": true,
    "slds-button_icon": true,
    "slds-modal__close": true,
    "custom-margin-top-right": true
  };
  var stc3 = {
    "title": "Close"
  };
  var stc4 = {
    classMap: {
      "icon-style": true
    },
    props: {
      "iconName": "utility:close",
      "size": "small"
    },
    key: 5
  };
  var stc5 = {
    "slds-left-alignment": true,
    "slds-modal__title": true,
    "slds-hyphenate": true,
    "slds-float_left": true
  };
  var stc6 = {
    "header-size": true
  };
  var stc7 = {
    "slds-modal__content": true
  };
  var stc8 = {
    "name": "content"
  };
  var stc9 = [];
  var stc10 = {
    classMap: {
      "slds-modal__footer": true
    },
    attrs: {
      "data-id": "footer"
    },
    key: 12
  };
  var stc11 = {
    "name": "footer"
  };
  function tmpl5($api, $cmp, $slotset, $ctx) {
    const { ncls: api_normalize_class_name, gid: api_scoped_id, b: api_bind, c: api_custom_element, st: api_static_fragment, h: api_element, s: api_slot } = $api;
    const { _m0, _m1, _m2 } = $ctx;
    return [$cmp.showModal ? api_element("div", stc04, [api_element("section", {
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
    }, [api_element("div", stc12, [api_element("header", {
      className: api_normalize_class_name($cmp.headerStyle),
      key: 3
    }, [!$cmp.isCloseButtonHidden ? api_element("button", {
      classMap: stc2,
      attrs: stc3,
      key: 4,
      on: _m0 || ($ctx._m0 = {
        "click": api_bind($cmp.hide)
      })
    }, [api_custom_element("lightning-icon", icon_default3, stc4), api_static_fragment($fragment12, 7)]) : null, api_element("h2", {
      classMap: stc5,
      attrs: {
        "id": api_scoped_id("modalHeader"),
        "tabindex": "-1"
      },
      key: 8
    }, [api_custom_element("lightning-formatted-rich-text", formattedRichText_default3, {
      classMap: stc6,
      props: {
        "value": $cmp.headerName
      },
      key: 9
    })])]), api_element("div", {
      classMap: stc7,
      attrs: {
        "data-id": "content",
        "id": api_scoped_id("modalBody"),
        "tabindex": "-1"
      },
      key: 10
    }, [api_slot("content", {
      attrs: stc8,
      key: 11,
      on: _m1 || ($ctx._m1 = {
        "slotchange": api_bind($cmp.handleSlotContentChange)
      })
    }, stc9, $slotset)]), api_element("footer", stc10, [api_slot("footer", {
      attrs: stc11,
      key: 13,
      on: _m2 || ($ctx._m2 = {
        "slotchange": api_bind($cmp.handleSlotFooterChange)
      })
    }, stc9, $slotset)])])])]) : null, $cmp.showModal ? !$cmp.shouldHideBackdrop ? api_static_fragment($fragment2, 15) : null : null];
  }
  var appModal_default2 = registerTemplate(tmpl5);
  tmpl5.slots = ["content", "footer"];
  tmpl5.stylesheets = [];
  tmpl5.stylesheetToken = "lwc-1hmq8uhhhg4";
  if (appModal_default) {
    tmpl5.stylesheets.push.apply(tmpl5.stylesheets, appModal_default);
  }
  if (empty_scoped_default) {
    tmpl5.stylesheets.push.apply(tmpl5.stylesheets, empty_scoped_default);
  }
  freezeTemplate(tmpl5);

  // myedd-app/modules/c/appModal/appModal.js
  var HEADER_THEME = {
    BASE: "slds-theme_alert-texture slds-theme_info",
    WARNING: "slds-theme_alert-texture slds-theme_warning",
    ERROR: "slds-theme_error slds-theme_alert-texture",
    OFFLINE: "slds-theme_alert-texture slds-theme_offline"
  };
  var AppModal = class extends LightningElement {
    constructor(...args) {
      super(...args);
      this.modelHeaderStyle = void 0;
      this.headerName = void 0;
      this.modalSize = void 0;
      this.isCloseButtonHidden = false;
      this.modalName = void 0;
      this.shouldHideBackdrop = false;
      this.showModal = void 0;
    }
    displayModal(show) {
      this.showModal = show;
      if (show) requestAnimationFrame(() => this.focusHeader());
    }
    focusHeader() {
      const header = this.template.querySelector("h2");
      if (header) {
        header.setAttribute("tabindex", "-1");
        header.focus();
        return;
      }
      const wrapper = this.template.querySelector('[data-id="modalWrapper"]');
      if (wrapper) {
        wrapper.setAttribute("tabindex", "-1");
        wrapper.focus();
      }
    }
    hideBackdrop() {
      this.shouldHideBackdrop = true;
    }
    hide() {
      this.showModal = false;
    }
    handleSlotContentChange() {
      const el = this.template.querySelector('[data-id="content"]');
      if (el) el.classList.remove("slds-hide");
    }
    handleSlotFooterChange() {
      const el = this.template.querySelector('[data-id="footer"]');
      if (el) el.classList.remove("slds-hide");
    }
    get headerStyle() {
      let theme = "";
      for (const [name, cls] of Object.entries(HEADER_THEME)) {
        if (this.modelHeaderStyle && this.modelHeaderStyle.toLowerCase() === name.toLowerCase()) {
          theme = cls;
          break;
        }
      }
      return "slds-modal__header " + theme;
    }
    get wrapperStyle() {
      let cls = "slds-modal slds-fade-in-open";
      if (this.modalSize) cls += " slds-modal_" + this.modalSize.toLowerCase();
      return cls;
    }
    /*LWC compiler v9.7.1*/
  };
  registerDecorators(AppModal, {
    publicProps: {
      modelHeaderStyle: {
        config: 0
      },
      headerName: {
        config: 0
      },
      modalSize: {
        config: 0
      },
      isCloseButtonHidden: {
        config: 0
      },
      modalName: {
        config: 0
      }
    },
    publicMethods: ["displayModal", "focusHeader", "hideBackdrop"],
    track: {
      shouldHideBackdrop: 1,
      showModal: 1
    }
  });
  var __lwc_component_class_internal5 = registerComponent(AppModal, {
    tmpl: appModal_default2,
    sel: "c-app-modal",
    apiVersion: 66
  });
  var appModal_default3 = __lwc_component_class_internal5;

  // myedd-app/modules/c/alertBanner/alertBanner.html
  var $fragment13 = parseFragment`<div class="d-flex container justify-content-between${0}"${2}><div class="alert-text${0}"${2}></div></div>`;
  var stc05 = {
    attrs: {
      "data-id": "childModal"
    },
    key: 2
  };
  function tmpl6($api, $cmp, $slotset, $ctx) {
    const { st: api_static_fragment, c: api_custom_element } = $api;
    return [$cmp.showBanner ? api_static_fragment($fragment13, 1) : null, api_custom_element("c-app-modal", appModal_default3, stc05)];
  }
  var alertBanner_default2 = registerTemplate(tmpl6);
  tmpl6.stylesheets = [];
  tmpl6.stylesheetToken = "lwc-g36hc29819";
  if (alertBanner_default) {
    tmpl6.stylesheets.push.apply(tmpl6.stylesheets, alertBanner_default);
  }
  if (empty_scoped_default) {
    tmpl6.stylesheets.push.apply(tmpl6.stylesheets, empty_scoped_default);
  }
  freezeTemplate(tmpl6);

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
  var __lwc_component_class_internal6 = registerComponent(AlertBanner, {
    tmpl: alertBanner_default2,
    sel: "c-alert-banner",
    apiVersion: 66
  });
  var alertBanner_default3 = __lwc_component_class_internal6;

  // myedd-app/modules/c/utilityHeader/utilityHeader.css
  function stylesheet6(token, useActualHostSelector, useNativeDirPseudoclass) {
    var shadowSelector = token ? "[" + token + "]" : "";
    var hostSelector = token ? "[" + token + "-host]" : "";
    var suffixToken = token ? "-" + token : "";
    return "@media only screen and (max-width : 768px) {.header-cagov-logo" + shadowSelector + " a" + shadowSelector + " {padding-left: 7%;}.group" + shadowSelector + " {padding-left: 28px;padding-right: 28px;}}@media only screen and (min-width: 278px) {.col-sm-6" + shadowSelector + " {flex: 0 0 auto;width: 50%;}}.dropdown-menu" + shadowSelector + " {overflow:hidden;margin-top: 4px;right: 0;padding: 0;width: 100%;border-radius: 0px 0px 15px 15px;border-width: 0px 1px 1px 1px;border-style: solid;border-color: #DDDBDA;background: linear-gradient(0deg, #FFFFFF, #FFFFFF), linear-gradient(0deg, #DDDBDA, #DDDBDA);}@media only screen and (min-width:769px) {.dropdown-menu" + shadowSelector + " {width: 347px;margin-right: -15px;}}.dropdown-menu" + shadowSelector + " li" + shadowSelector + " {padding-right: 0;padding-left: 0;}.utility-header" + shadowSelector + " .ca-gov-icon-globe" + shadowSelector + " {vertical-align: 0;}.utility-header" + shadowSelector + " .ca-gov-icon-caret-down" + shadowSelector + " {font-size: 23px;}.dropdown-toggle" + shadowSelector + " {font-family: 'Source Sans Pro', sans-serif;}.dropdown-toggle" + shadowSelector + "::after {display: none;}.dropdown-item" + shadowSelector + " {padding: 22px 29px;color: #333333;font-size: 20px;line-height: 16px;letter-spacing: 0.3px;}.dropdown-item:hover" + shadowSelector + " {background-color: #1E90FF;color: #ffffff;}.logo-height" + shadowSelector + " {height: 25px !important;}@media only screen and (max-width: 769px) {.dropdown" + shadowSelector + " {position: initial;}.dropdown-menu" + shadowSelector + " {border-radius: unset;min-width: unset;width: 100%;}.dropdown-item" + shadowSelector + " {padding: 20px 19px;line-height: 20px;white-space: normal;}}.selected-language" + shadowSelector + " {background-color: #F0F0F4;}.dropdown-menu" + shadowSelector + " li" + shadowSelector + " {display: block;}.utility-header" + shadowSelector + " a:focus" + shadowSelector + " {color: unset;}.utility-header" + shadowSelector + " a:hover" + shadowSelector + " {color: white;}a" + shadowSelector + " {transition: unset;}";
  }
  var utilityHeader_default = [stylesheet6];

  // myedd-app/modules/c/utilityHeader/utilityHeader.html
  var $fragment14 = parseFragment`<div class="col-lg-7 col-md-10 col-sm-6 social-media-links${0}"${2}><div class="header-cagov-logo${0}"${2}><a href="javascript:void(0)"${3}><span class="sr-only${0}"${2}>CA.gov</span><img${"a5:src"} class="pos-rel logo-height${0}" alt aria-hidden="true"${2}></a></div></div>`;
  var $fragment22 = parseFragment`<a${"a0:aria-label"} tabindex="0" name="custom" class="dropdown-toggle body-text${0}" data-bs-toggle="dropdown" aria-expanded="false"${2}><i class="ca-gov-icon-globe${0}"${2}></i>${"t2"}<i class="ca-gov-icon-caret-down${0}"${2}></i></a>`;
  var $fragment3 = parseFragment`<li${3}><a data-id="myFocussedLink" href="javascript:;" tabindex="0" class="dropdown-item${0}"${"a1:data-code"}${"a1:data-label"}${2}>${"t2"}</a></li>`;
  var stc06 = {
    classMap: {
      "utility-header": true
    },
    key: 0
  };
  var stc13 = {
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
  function tmpl7($api, $cmp, $slotset, $ctx) {
    const { sp: api_static_part, st: api_static_fragment, b: api_bind, d: api_dynamic_text, k: api_key, i: api_iterator, h: api_element } = $api;
    const { _m0, _m1, _m2 } = $ctx;
    return [api_element("div", stc06, [api_element("div", stc13, [api_element("div", stc22, [api_element("div", stc32, [api_static_fragment($fragment14, 5, [api_static_part(5, {
      attrs: {
        "src": $cmp.caGovLogoGold
      }
    }, null)]), api_element("div", stc42, [$cmp.hasLanguageOptions ? api_element("div", stc52, [api_static_fragment($fragment22, 9, [api_static_part(0, {
      on: _m1 || ($ctx._m1 = {
        "click": api_bind($cmp.toggleDropdown),
        "keyup": api_bind($cmp.handleEnterDropdown)
      }),
      attrs: {
        "aria-label": $cmp.languageAriaLabel
      }
    }, null), api_static_part(2, null, "\xA0 " + api_dynamic_text($cmp.displayLanguage) + " \xA0")]), api_element("ul", stc62, api_iterator($cmp.languageOptions, function(o) {
      return api_static_fragment($fragment3, api_key(12, o.value), [api_static_part(1, {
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
  var utilityHeader_default2 = registerTemplate(tmpl7);
  tmpl7.stylesheets = [];
  tmpl7.stylesheetToken = "lwc-46c8tca4vg9";
  if (utilityHeader_default) {
    tmpl7.stylesheets.push.apply(tmpl7.stylesheets, utilityHeader_default);
  }
  if (empty_scoped_default) {
    tmpl7.stylesheets.push.apply(tmpl7.stylesheets, empty_scoped_default);
  }
  freezeTemplate(tmpl7);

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
  var getSupportedLanguageList = () => call("SelfRegistration.getSupportedLanguageList", {});
  var sessionTimerDetails = (p) => call("SelfRegistration.sessionTimerDetails", p);
  var getPasswordPolicy = () => call("SelfRegistration.getPasswordPolicy", {});
  var getEmailDomain = () => call("SelfRegistration.getEmailDomain", {});
  var byPassGmailValidation = () => call("SelfRegistration.byPassGmailValidation", {});
  var getUniqueName = (p) => call("SelfRegistration.getUniqueName", p);
  var oktaUserCreation = (p) => call("SelfRegistration.oktaUserCreation", p);
  var sendEmailToControllerResend = (p) => call("SelfRegistration.sendEmailToControllerResend", p);
  var encodeEmail = (p) => call("Utility.encodeEmail", p);
  var decodeEmail = (p) => call("Utility.decodeEmail", p);
  var getExpiryDate = (p) => call("SelfRegistration.getExpiryDate", p);
  var decodeUserEmail = (p) => call("SelfRegistration.decodeUserEmail", p);
  var homePageRedirection = (p) => call("MFAChallenge.homePageRedirection", p);
  var closeSessionWithId = (p) => call("MFAChallenge.closeSessionWithId", p);
  var encodePassword = (p) => call("Utility.encodePassword", p);
  var getSocureStatus = () => call("IDP_CreateContactProfile.getSocureStatus", {});
  var findFactor = (p) => call("MFAChallenge.findFactor", p);
  var mfaChallenge = (p) => call("MFAChallenge.mfaChallenge", p);
  var mfaChallengeVerify = (p) => call("MFAChallenge.mfaChallengeVerify", p);
  var mfaChallengeResend = (p) => call("MFAChallenge.mfaChallengeResend", p);
  var getUserId = (p) => call("SelfRegistration.getUserId", p);
  var getSecurityQuestionUser = (p) => call("MFASecurityQuestion.getUser", p);
  var createUserLockedOutTransaction = (p) => call("Utility.createUserLockedOutTransaction", p);

  // myedd-app/modules/c/nav/nav.js
  var SITE_BASE = "/myedd";
  function siteUrl(path) {
    return SITE_BASE + path;
  }
  function openSitePage(path) {
    window.open(siteUrl(path), "_self");
  }
  function urlParam(name) {
    return new URL(window.location.href).searchParams.get(name);
  }
  function hashState() {
    return (window.location.hash || "").replace(/^#/, "").split("&")[0];
  }

  // myedd-app/modules/c/utilityHeader/utilityHeader.js
  var UtilityHeader = class extends LightningElement {
    constructor(...args) {
      super(...args);
      this.caGovLogoGold = "/resource/1732588578000/new_ca_image";
      this.showModalPopup = false;
      this.navigate = void 0;
      this.languageOptions = [];
      this.displayLanguage = void 0;
      this.languageMap = /* @__PURE__ */ new Map();
      this.runOnce = true;
      this.displayLanguageCode = void 0;
      this.languageAriaLabel = "Language Dropdown";
    }
    get hasLanguageOptions() {
      return this.languageOptions != null && this.languageOptions.length > 0;
    }
    connectedCallback() {
      this.displayLanguageCode = urlParam("language") || "";
      this.handleRetrieveActiveLanguages();
      this._handler = this.close.bind(this);
      this._eschandler = this.handleEscKey.bind(this);
      document.addEventListener("click", this._handler);
      document.addEventListener("keyup", this._eschandler);
    }
    disconnectedCallback() {
      document.removeEventListener("click", this._handler);
      document.removeEventListener("keyup", this._eschandler);
    }
    toggleDropdown(e) {
      const menu = this.template.querySelector(".dropdown-menu");
      if (menu.classList.contains("show")) menu.classList.remove("show");
      else menu.classList.add("show");
      e.stopPropagation();
      return false;
    }
    /** Choosing a language reloads the page with that language in its address. */
    handleClick(e) {
      e.stopPropagation();
      const code = e.currentTarget.dataset.code;
      const here = new URL(window.location.href);
      if (here.searchParams.get("language") === code) return;
      here.searchParams.set("language", code);
      window.open(here.pathname + here.search + here.hash, "_self");
    }
    close() {
      const menu = this.template.querySelector(".dropdown-menu");
      if (menu && menu.classList.contains("show")) {
        menu.classList.remove("show");
        menu.classList.add("hide");
      }
    }
    handleRetrieveActiveLanguages() {
      getSupportedLanguageList().then((rows) => {
        if (!rows) return;
        for (const row of rows) {
          this.languageMap.set(row.Language_Code__c, row);
          this.languageOptions = [...this.languageOptions, {
            label: row.Language_Name__c,
            value: row.Language_Code__c
          }];
        }
        this.displayLanguage = this.languageMap.get(urlParam("language")).Display_Language__c;
        this.languageAriaLabel += this.displayLanguage;
      }).catch(() => {
      });
    }
    renderedCallback() {
      if (!this.runOnce || !this.displayLanguageCode) return;
      const current = this.template.querySelector('a.dropdown-item[data-code="' + this.displayLanguageCode + '"]');
      if (current) {
        current.closest("li").classList.add("selected-language");
        this.runOnce = false;
      }
    }
    handleEnterDropdown(e) {
      if (e.keyCode === 13 || e.key === "Enter") this.toggleDropdown(e);
    }
    handleEscKey(e) {
      if (e.key === "Escape") this.close();
    }
    /*LWC compiler v9.7.1*/
  };
  registerDecorators(UtilityHeader, {
    fields: ["caGovLogoGold", "showModalPopup", "navigate", "languageOptions", "displayLanguage", "languageMap", "runOnce", "displayLanguageCode", "languageAriaLabel"]
  });
  var __lwc_component_class_internal7 = registerComponent(UtilityHeader, {
    tmpl: utilityHeader_default2,
    sel: "c-utility-header",
    apiVersion: 66
  });
  var utilityHeader_default3 = __lwc_component_class_internal7;

  // myedd-app/modules/c/navigation/navigation.css
  function stylesheet7(token, useActualHostSelector, useNativeDirPseudoclass) {
    var shadowSelector = token ? "[" + token + "]" : "";
    var hostSelector = token ? "[" + token + "-host]" : "";
    var suffixToken = token ? "-" + token : "";
    return [useActualHostSelector ? ":host {" : hostSelector + " {", "--edd-primary-color: #046B99;--edd-default-font-color: #333333;--edd-primary-font-color: #FFFFFF;--edd-default-font-size: 20px;--edd-default-font-family: 'Public Sans', sans-serif;--edd-danger-color: #D24532;--edd-input-focus-color: #9746FF;--edd-secondary-button-color: #555555;--edd-understated-color: #E1F2F7;--edd-success-color: #16872E;--edd-warning-color: #FDB81E;--edd-btn-default-border-color: #555555;--edd-hover-color: #B55E00;--edd-secondary-font-family: 'Bree Serif', sans-serif;--edd-default-letter-spacing: 0.3px;--edd-default-line-height: 30px;--edd-default-line-height-mobile: 30px;}*", shadowSelector, " {font-family: var(--edd-default-font-family);font-size: var(--edd-default-font-size);color: var(--edd-default-font-color);line-height: var(--edd-default-line-height);letter-spacing: var(--edd-default-letter-spacing);}.container-fluid", shadowSelector, " {background-color: #ffffff;}.edd-form-information", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .edd-mr-bottom-header", shadowSelector, " {margin-bottom: 30px;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 45px;}.edd-mr-top-bottom", shadowSelector, " {margin-top: 30px !important;margin-bottom: 30px !important;}h1", shadowSelector, ",h2", shadowSelector, ",h3", shadowSelector, ",h4", shadowSelector, ",h5", shadowSelector, ",h6", shadowSelector, ",button", shadowSelector, ",button", shadowSelector, " label", shadowSelector, " {font-family: var(--edd-secondary-font-family);}button", shadowSelector, " label", shadowSelector, " {color: var(--edd-primary-font-color);font-weight: normal;}a", shadowSelector, " {color: var(--edd-primary-color);background-image: -webkit-linear-gradient(right, var(--edd-primary-color) 50%, transparent 50%);background-image: -moz-linear-gradient(right, var(--edd-primary-color) 50%, transparent 50%);background-image: linear-gradient(to right, var(--edd-primary-color) 50%, transparent 50%);background-repeat: repeat-x;background-size: 2px 1px;background-position: center bottom 4%;background-origin: padding-box;text-decoration: none !important;}.form-select", shadowSelector, " {background-image: url('/sfsites/c/resource/ca_icons/caret-down-solid.svg') !important;}.white-background", shadowSelector, " {background-color: #fff;}.white-text", shadowSelector, " {color: #fff;}.edd-required", shadowSelector, " {color: var(--edd-danger-color);font-weight: bold;font-size: 20px;line-height: unset;}.form-group", shadowSelector, " {margin-bottom: unset;}.left-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0 0 28px;}.center-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0 0 20px;}.edd-form", shadowSelector, " .edd-link-bottom", shadowSelector, " {padding: 0 0 35px;}.edd-body", shadowSelector, " {min-height: 600px;}.required-label", shadowSelector, " {color: var(--edd-danger-color) !important;font-weight: bold;}.slds-form-element__help", shadowSelector, ",.slds-form-element__helper", shadowSelector, " {--bs-text-opacity: 1;color: rgba(var(--bs-danger-rgb), var(--bs-text-opacity)) !important;font-family: var(--edd-default-font-family) !important;font-size: var(--edd-default-font-size) !important;}input:not([type='checkbox'], [type='radio'])", shadowSelector, ",select", shadowSelector, " {height: 60px;border-radius: 15px;border-color: #888888;border: 1px solid #888888;margin-bottom: 8px;margin-top: 8px;}.form-control:focus", shadowSelector, ",.form-select:focus", shadowSelector, " {box-shadow: unset !important;}input:focus", shadowSelector, ",.edd-input:focus", shadowSelector, " {border: 2px solid #9746FF;outline: unset !important;}.edd-btn:focus", shadowSelector, " {}.edd-password-toggle", shadowSelector, " {float: right;font-size: 20px;cursor: pointer;display: flex;align-items: center;justify-content: unset;position: relative;width: 79px;color: #006892;line-height: 18px;}.ca-gov-icon-eye", shadowSelector, ':before {content: "\\e91f";color: #006892;font-size: 30px;line-height: 45px;}.ca-gov-icon-eye-slash', shadowSelector, " {color: #006892;font-size: 30px;}.card-default", shadowSelector, " {background-color: var(--edd-default-color);}.card-understated", shadowSelector, " {background-color: var(--edd-understated-color);}.card-error", shadowSelector, " {background-color: var(--edd-danger-color);color: white !important;}.card-success", shadowSelector, " {background-color: var(--edd-success-color);color: white !important;}.card-primary", shadowSelector, " {background-color: var(--edd-primary-color);color: white !important;}.card-warning", shadowSelector, " {background-color: var(--edd-warning-color);color: #333333 !important;}.card-understated2", shadowSelector, " {background-color: var(--edd-understated-color);}.card-style", shadowSelector, " {min-height: 2.625rem;font-size: 16px;padding-top: 0.5em;}.card-body", shadowSelector, " {font-size: 16px;}.card-default-border", shadowSelector, " {border-color: var(--edd-default-color);}.card-understated-border", shadowSelector, " {border-color: var(--edd-understated-color);}.card-error-border", shadowSelector, " {border-color: var(--edd-danger-color);}.card-success-border", shadowSelector, " {border-color: var(--edd-success-color);}.card-primary-border", shadowSelector, " {border-color: #17A2B8;}.card-warning-border", shadowSelector, " {border-color: var(--edd-warning-color);}.card-understated2-border", shadowSelector, " {border-color: var(--edd-understated-color);}.padding-after-icon", shadowSelector, " {padding-right: 0.5rem;}.edd-btn", shadowSelector, " {border-radius: 15px;min-height: 60px;padding: 15px 22px;}.edd-btn", shadowSelector, ",.edd-btn-large", shadowSelector, " {width: 100%;font-size: 21px;}.btn:focus", shadowSelector, " {border: none;}.edd-btn-primary", shadowSelector, " {color: var(--edd-primary-font-color);background-color: var(--edd-primary-color);border: 1px solid var(--edd-primary-color);}.edd-btn-primary:hover", shadowSelector, " {color: #fff;background-color: #035376;border: 1px solid #035376;}.edd-btn-secondary", shadowSelector, " {color: var(--edd-secondary-button-color);background-color: whitesmoke;border: 1px solid var(--edd-secondary-button-color);}.edd-btn-secondary:hover", shadowSelector, " {color: #02374e;background-color: #fff;border: 1px solid#000;}button", shadowSelector, " .edd-icon", shadowSelector, " {color: #ffff;font-size: 30px !important;padding-right: 13px;}.valid", shadowSelector, ",.valid", shadowSelector, " i", shadowSelector, ",.valid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-success-color);}.invalid", shadowSelector, ",.invalid", shadowSelector, " i", shadowSelector, ",.invalid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-danger-color);}@media only screen and (min-width : 300px) {.left-div-form", shadowSelector, " {margin: 31px 0 50px;}.bottom-footer", shadowSelector, " {text-align: center;}}@media only screen and (max-width : 400px) {.edd-btn", shadowSelector, " label", shadowSelector, " {word-break: break-word;}}@media only screen and (min-width : 768px) {.left-div-form", shadowSelector, " {margin: 42px 0 50px;}.edd-btn", shadowSelector, " {min-width: 8.125rem;width: auto;}.edd-btn-large", shadowSelector, " {min-height: 44px;height: auto;min-width: 220px;width: auto;}.bottom-footer", shadowSelector, " {text-align: start;}.help-links", shadowSelector, " li", shadowSelector, " {padding-right: 30px;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-right: 1rem !important;margin-bottom: 0.5rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-left: 1rem !important;margin-bottom: 0.5rem !important;}}@media only screen and (min-width : 1200px) {.button-style", shadowSelector, " {width: 30%;}.left-div-form", shadowSelector, " {margin: 40px 0 50px;}.w-max-content", shadowSelector, " {width: max-content;}}@media only screen and (min-width : 1440px) {.button-style", shadowSelector, " {width: 30%;}.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 9.5em 0em !important;}.left-div-form", shadowSelector, " {margin: 40px 0 50px;}ul.navbar-nav", shadowSelector, " li", shadowSelector, " {padding: 0em 2em 0em 2em;}.nav-icon", shadowSelector, " {font-size: 32px;}}@media screen and (max-width : 1680px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 8.4em 0em !important;}}@media screen and (max-width : 1440px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 5.5em 0em !important;}}@media screen and (max-width : 1366px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 4.5em 0em !important;}}@media screen and (max-width : 1280px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 1em 0em !important;}}@media screen and (max-width : 768px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0px 28px 0px 28px !important;}.help-links", shadowSelector, " {text-align: center;}.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, "::after {content: '|';padding: 5px;color: #fff;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 35px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 25px;}}@media screen and (min-width : 769px) {.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 45px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .language-link-div.edd-mr-bottom", shadowSelector, " {margin-bottom: 26px;}}@media only screen and (width:768px) {.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, "::after {content: '';}}input", shadowSelector, "::-ms-reveal {display: none;}.message-header", shadowSelector, " {font-size: 28.8px;}.message-body", shadowSelector, " {line-height: 40px;letter-spacing: 0.3px;}.edd-input-error", shadowSelector, " {box-sizing: border-box;border: 2px solid var(--edd-danger-color) !important;}@media only screen and (width:768px) {", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 18px !important;}}", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 20px !important;--lwc-heightInput: 60px !important;--slds-c-input-radius-border: 15px !important;--slds-c-input-color-border: #888888 !important;--lwc-colorBorderError: var(--edd-danger-color) !important;}", useActualHostSelector ? ":host .selectQuestion-combo" : hostSelector + " .selectQuestion-combo", shadowSelector, " {--slds-c-input-shadow: unset !important;}.icon-bgcolor", shadowSelector, " {background-color: #daa520;}.iconspace", shadowSelector, " {padding-right: 5px;}.pt-30", shadowSelector, " {padding-top: 30px;}.ft-inherit", shadowSelector, " {font-size: inherit;line-height: inherit;letter-spacing: inherit;}h1", shadowSelector, " {font-size: 36px;line-height: 44px;letter-spacing: 0.3px;}.help-text", shadowSelector, ",.intro-text", shadowSelector, ",.help-text", shadowSelector, ">*", shadowSelector, ",.intro-text", shadowSelector, ">*", shadowSelector, " {font-size: 24px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ",.body-text", shadowSelector, ",.body-text", shadowSelector, ">*", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}button", shadowSelector, ",button", shadowSelector, " label", shadowSelector, " {font-size: 21px;line-height: 26px;letter-spacing: 0.7px;}.req-text", shadowSelector, ",.req-text", shadowSelector, " *", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}@media only screen and (max-width : 769px) {h1", shadowSelector, " {font-size: 32px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ", .help-text", shadowSelector, ", .intro-text", shadowSelector, ", .body-text", shadowSelector, ", .help-text", shadowSelector, ">*", shadowSelector, ", .intro-text", shadowSelector, ">*", shadowSelector, ", .body-text", shadowSelector, ">*", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.1px;}.edd-grp-btn-bottom", shadowSelector, " {margin-bottom: 1rem;}}.form-control-label", shadowSelector, " {line-height: 30px;}.text-danger", shadowSelector, " {color: #D24532 !important;line-height: 24px;}.skip-link", shadowSelector, " {position: absolute;top: -2px;z-index: 9999;font-size: 15px;margin-left: 10px;background: #fffbfb;border-bottom-right-radius: 5px;padding: 0 8px;left: 50% !important;transform: translate(-50%, -100%);clip: unset;border-bottom-left-radius: 5px;}.skip-link:focus", shadowSelector, " {transform: translate(-50%, 0%);}.skip-link:hover", shadowSelector, " {color: var(--edd-default-font-color);text-decoration: underline !important;}h1:focus-visible", shadowSelector, " {outline: unset;}.main-content", shadowSelector, ' {min-height: unset;}[type="checkbox"]:not(:checked)', shadowSelector, ',[type="checkbox"]:checked', shadowSelector, ' {position: absolute;left: -9999px;}[type="checkbox"]:not(:checked)', shadowSelector, "+label", shadowSelector, ',[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, ' {display: inline-block;margin-left: 0.5rem;}[type="checkbox"]:not(:checked)', shadowSelector, "+label", shadowSelector, ':before,[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, `:before {content: '';position: absolute;left: 0px;top: 7px;width: 25px;height: 25px;border: 2px solid #888888;background: #ffffff;border-radius: 2px;box-shadow: inset 0 1px 3px rgba(0, 0, 0, .1);}[type="checkbox"]:not(:checked)`, shadowSelector, "+label", shadowSelector, ':after,[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, `:after {content: '';position: absolute;top: 9px;left: 8px;font-size: 20px;line-height: 1.2;color: #0070D2;transition: all .2s;font-weight: bold;transform: rotate(45deg) !important;height: 15px;width: 9px;border-bottom: 4px solid #0070D2;border-right: 4px solid #0070D2;}[type="checkbox"]:not(:checked)`, shadowSelector, "+label", shadowSelector, ':after {opacity: 0;transform: scale(0);}[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, ':after {opacity: 1;transform: scale(1);}[type="checkbox"]:disabled:not(:checked)', shadowSelector, "+label", shadowSelector, ':before,[type="checkbox"]:disabled:checked', shadowSelector, "+label", shadowSelector, ':before {box-shadow: none;border-color: #888888;background-color: #dddddd;}[type="checkbox"]:disabled:checked', shadowSelector, "+label", shadowSelector, ':after {color: #999999;}[type="checkbox"]:disabled', shadowSelector, "+label", shadowSelector, " {color: #aaaaaa;}.noBottomMargin", shadowSelector, " {margin-bottom: 0 !important;}*", shadowSelector, " {font-family: 'Source Sans Pro', sans-serif;font-size: 16px;}.navbar-light", shadowSelector, " .navbar-nav", shadowSelector, " .nav-link", shadowSelector, " {color: #333333;}.navbar", shadowSelector, " {background-color: #fff !important;}.navbar-light", shadowSelector, " .navbar-toggler", shadowSelector, " {border: unset;}.gold-bar", shadowSelector, " {border-bottom: 5px solid #fdb81e;}.nav-link:hover", shadowSelector, " .nav-icon", shadowSelector, " {color: var(--edd-hover-color);}.nav-icon", shadowSelector, " {color: var(--edd-primary-color);}.navbar-light", shadowSelector, " .navbar-toggler-icon", shadowSelector, " {background-image: unset;-webkit-transform: rotate(0deg);-moz-transform: rotate(0deg);-o-transform: rotate(0deg);transform: rotate(0deg);-webkit-transition: .5s ease-in-out;-moz-transition: .5s ease-in-out;-o-transition: .5s ease-in-out;transition: .5s ease-in-out;}.navbar-light", shadowSelector, " .navbar-toggler-icon.open", shadowSelector, " {background-image: url('/sfsites/c/resource/ca_images/hamburger_svg.svg');width: 35.17px;height: 35px;}.navbar-light", shadowSelector, " .navbar-toggler-icon.close", shadowSelector, " {background-image: url('/sfsites/c/resource/ca_images/hamburger_close.svg');}.nav-link", shadowSelector, " {text-decoration: none;}.navbar-collapse", shadowSelector, " {flex-direction: row-reverse;-webkit-transition: max-height 0.5s ease-in-out;-moz-transition: max-height 0.5s ease-in-out;-o-transition: max-height 0.5s ease-in-out;transition: max-height 0.5s ease-in-out;overflow: auto;}.nav-item:hover", shadowSelector, ",.nav-item:focus", shadowSelector, " {background: unset;}.nav-link:hover", shadowSelector, ",.nav-item:hover", shadowSelector, ",.nav-icon:hover", shadowSelector, " {color: var(--edd-hover-color) !important;}.nav-icon", shadowSelector, " {font-size: 20px;}.navbar-toggler:focus", shadowSelector, " {box-shadow: unset;outline: unset !important;}@media only screen and (min-width : 1024px) {.navbar-nav", shadowSelector, " {position: absolute;}.nav-item", shadowSelector, " {height: 87px;align-items: center;display: flex;margin-top: 0;}.nav-icon", shadowSelector, " {position: relative;top: 5px;}.nav-item:hover", shadowSelector, " {border-bottom: 5px solid var(--edd-primary-color);color: var(--edd-hover-color) !important;}.nav-item:hover", shadowSelector, ">.nav-link", shadowSelector, " {color: var(--edd-hover-color) !important;}.nav-item:hover", shadowSelector, ">.nav-link", shadowSelector, ">.nav-icon", shadowSelector, " {margin-top: 4.4px;}}@media only screen and (min-width : 1280px) {.nav-icon", shadowSelector, " {font-size: 23px;position: relative;top: 5px;}}@media only screen and (max-width : 1024px) {.nav-link", shadowSelector, " span", shadowSelector, " {padding: 6px;}}@media only screen and (min-width : 991px) {.nav-icon", shadowSelector, " {font-size: 21px;}}@media only screen and (max-width : 991px) {.nav-item:not(:last-child)", shadowSelector, " {border-bottom: 1px solid #E1F2F7;}}@media only screen and (max-width : 769px) {*", shadowSelector, " {font-family: var(--edd-default-font-family);font-size: var(--edd-default-font-size);}.navbar", shadowSelector, " .container", shadowSelector, " {padding: 0;margin: 0px !important;}.navbar-brand", shadowSelector, " {padding: 0px 28px 0px 28px;}.nav-item", shadowSelector, " {padding-left: 12px;}.navbar-toggler", shadowSelector, " {right: 22px;position: relative;padding: 0;}.nav-item:hover", shadowSelector, ">.nav-link", shadowSelector, ">.nav-icon", shadowSelector, ", .nav-item:focus", shadowSelector, ">.nav-link", shadowSelector, ">.nav-icon", shadowSelector, ", .nav-item:active", shadowSelector, ">.nav-link", shadowSelector, ">.nav-icon", shadowSelector, " {color: var(--edd-hover-color) !important;}.navbar-brand", shadowSelector, " {padding-bottom: 10px;}.navbar", shadowSelector, " {padding: 11px 0px 0px;}.nav-icon", shadowSelector, " {font-size: 25px;}.nav-icon.ca-gov-icon-arrow-fill-left", shadowSelector, " {font-size: 22px;}.nav-link", shadowSelector, " {padding: 18px 0px;}}@media only screen and (max-width : 370px) {.navbar-brand", shadowSelector, " {width: 180px;}}.navbar-brand", shadowSelector, ",.nav-link", shadowSelector, " {background-image: none;}.navbar-collapse.showMenu", shadowSelector, " {max-height: 290px;}.navbar-collapse.hideMenu", shadowSelector, " {max-height: 0px;overflow: auto;}.nav-icon3", shadowSelector, " {height: 50px;-webkit-transform: rotate(0deg);-moz-transform: rotate(0deg);-o-transform: rotate(0deg);transform: rotate(0deg);-webkit-transition: .5s ease-in-out;-moz-transition: .5s ease-in-out;-o-transition: .5s ease-in-out;transition: .5s ease-in-out;}@media only screen and (width :1024px) {.nav-link", shadowSelector, " {font-size: 16px;letter-spacing: 0px;line-height: 20px;}ul.navbar-nav", shadowSelector, " li", shadowSelector, " {padding: 0em 1em;}}@media only screen and (min-width: 768px) {.navbar-brand", shadowSelector, " img", shadowSelector, " {width: 110.5px;height: 65px;max-width: none;}}@media only screen and (max-width: 768px) {.navbar-brand", shadowSelector, " img", shadowSelector, " {width: 85px;height: 50px;max-width: none;}}"].join("");
  }
  var navigation_default = [stylesheet7];

  // myedd-app/modules/c/navigation/navigation.html
  var $fragment15 = parseFragment`<a class="navbar-brand${0}" href="javascript:void(0)"${2}><img${"a1:src"} class="d-none d-lg-block d-md-block${0}" alt="EDD Employment Development Department State of California Home"${2}><img${"a2:src"} class="d-block d-lg-none d-md-none${0}" alt="EDD Employment Development Department State of California Home"${2}></a>`;
  var $fragment23 = parseFragment`<button class="navbar-toggler nav-icon3${0}" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNavDropdown"${"a0:aria-controls"} aria-expanded="false" aria-label="Toggle navigation"${2}><span class="navbar-toggler-icon open${0}"${2}></span></button>`;
  var $fragment32 = parseFragment`<div class="navbar-collapse hideMenu${0}"${"a0:id"}${2}><ul class="navbar-nav${0}"${2}><li class="nav-item${0}"${2}><a class="nav-link d-lg-grid text-lg-center active home-icon${0}" aria-current="page" href="javascript:void(0)"${2}><span class="ca-gov-icon-home nav-icon home-icon${0}" aria-hidden="true"${2}></span>${"t5"}</a></li><li class="nav-item${0}"${2}><a class="nav-link d-lg-grid text-lg-center profile-icon${0}" href="javascript:void(0)"${2}><span class="ca-gov-icon-person nav-icon profile-icon${0}" aria-hidden="true"${2}></span>${"t9"}</a></li><li class="nav-item${0}"${2}><a class="nav-link d-lg-grid text-lg-center logout-icon${0}" href="javascript:void(0)"${2}><span class="ca-gov-icon-arrow-fill-left nav-icon logout-icon${0}" aria-hidden="true"${2}></span>${"t13"}</a></li></ul></div>`;
  var stc07 = {
    classMap: {
      "navbar": true,
      "navbar-expand-lg": true,
      "navbar-light": true,
      "bg-light": true,
      "gold-bar": true
    },
    key: 0
  };
  var stc14 = {
    classMap: {
      "container": true
    },
    key: 1
  };
  function tmpl8($api, $cmp, $slotset, $ctx) {
    const { sp: api_static_part, st: api_static_fragment, gid: api_scoped_id, b: api_bind, d: api_dynamic_text, h: api_element } = $api;
    const { _m0, _m1, _m2, _m3, _m4 } = $ctx;
    return [api_element("nav", stc07, [api_element("div", stc14, [api_static_fragment($fragment15, 3, [api_static_part(1, {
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
    }, null)]) : null, $cmp.navbar ? api_static_fragment($fragment32, 7, [api_static_part(0, {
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
  var navigation_default2 = registerTemplate(tmpl8);
  tmpl8.stylesheets = [];
  tmpl8.stylesheetToken = "lwc-2li8muptdga";
  if (navigation_default) {
    tmpl8.stylesheets.push.apply(tmpl8.stylesheets, navigation_default);
  }
  if (empty_scoped_default) {
    tmpl8.stylesheets.push.apply(tmpl8.stylesheets, empty_scoped_default);
  }
  freezeTemplate(tmpl8);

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
    English: "English",
    // Create Your Account
    Registration_Register_your_acc: "Create Your Account",
    Registration_Enter_your_information: "Enter your information to create your myEDD account.",
    Register_Reqiured: "Required Field",
    Registration_Confirm_Email: "Confirm Email",
    Registration_Confirm_Password: "Confirm Password",
    Registration_Written_Language_Preference: "Written Language Preference",
    Registration_Written_Language_Instruction: "The language you select will be used for your myEDD account, emails, and texts.",
    Registration_Agreement: "I agree to keep my contact information updated, accept emails about this account, and\n            report any fraudulent account activity to the EDD.",
    Registration_Submit: "Submit",
    Language_Preference: "Select a written language preference.",
    Terms_and_Conditions_Validation: "You must agree to the terms and conditions.",
    Email_Address_Exists_in_Okta: "Email already in use.",
    Email_Address_Exists_in_SF: "Email already in use.",
    Confirm_Email_Validation: "Email does not match.",
    Password_does_not_match: "Password does not match.",
    Registration_Password_must_meet_all_requirements: "Password must meet all requirements.",
    Registration_Page_Success_Header: "Check Your Email",
    registration_success_card: `We sent an email to <p style="overflow-wrap: break-word;">#.</p></br>
            Check your email to confirm your myEDD account. You have 48 hours to finish setting up
            your account.<br/><br/>
            <strong>Didn't get the email?</strong><br/>
            Check your spam folder or&nbsp;`,
    Registration_Success_Card_Email: "resend the email",
    Back_To_Login: "Back to Login",
    Registration_Failed_Header: "Oops, That Didn't Work",
    registration_failure_card: `We're working to fix the problem. Please try creating your account later or call <span style="white-space: nowrap;">1-833-876-9333.</span>`,
    Registration_Failure_Card_Button: "Create Your Account",
    Email_Resent: "Email Resent",
    Resend_Email_Registration: "If you need to use a different email, you can create your account again.",
    Close: "Close",
    Dot_Change: ".",
    myEDDMaintenance: "myEDD Maintenance",
    myEDDMaintenance_Content: "myEDD is not available due to maintenance. Please try again later.",
    // Email field
    Email_Address_Validation: "Email cannot include accents or special characters.",
    Validate_Email_Address: "Enter a valid email.",
    Gmail_Validation: "Enter a valid email such as example@gmail.com.",
    Email_Space_Validation: "Email cannot include spaces.",
    Invalid_Email_Error_Note: "Enter a valid email such as example@mail.com.",
    Email_Length_Validation: "must be 80 characters or less.",
    // Password field
    PasswordRequired: "Password is required.",
    PasswordRequiredSecurity: "Enter your password.",
    Use: "Use&nbsp;",
    Or_more_characters: "&nbsp;or more characters",
    Korean_Password_Validation: "or more characters",
    Exclude_Email: "Your password cannot have your email",
    does_not_meet_the_requirements: "Password must meet all requirements.",
    Register_Enter_a_valid_password: "Enter a valid password.",
    Accents_special_characters: "Password cannot include accents or special characters.",
    Enter_Current_Passsword: "Enter your current password.",
    New_Password_Validation: "New password must meet all requirements.",
    Registration_Pwd_Show: "Show",
    Registration_Pwd_Hide: "Hide",
    // Login page
    English_Chosen: "Espa\xF1ol",
    Spanish_Chosen: "English",
    Registration_Expired_Header: "Your Information Was Not Saved",
    Registration_Expired: "We're sorry, your confirmation email expired. Your information was not saved.\n            You will need to create your account again.",
    Registration_Success_Header: "Email Confirmed",
    Registration_Success: "You can now log in to your account.",
    Registration_Expired_Note_Header: "Your Confirmation Email Will Expire Soon",
    Registration_Expired_Note: '<span style="line-height: 20px;">Your confirmation email will expire on:</span><br/> \n            <p style="text-align:center;margin-top: 10px;margin-bottom: 10px;line-height: 20px;"> <strong> {0} </strong> </p>\n            <span style="line-height: 20px;">If your email expires, you will need to create your account again.</span>',
    Registration_Registered_Header: "Email Already Confirmed",
    Registration_Registered: "You can now log in to your account.",
    Security_Question_Error_Message_Header: "System Error",
    Exp_Email_Confirmation_Email_Expired: "Confirmation Email Expired",
    Homepage_Warning_Header: "Verify Your Identity",
    Protect_Your_Account: "Protect Your Account",
    Protect_Factor_Subtitle: "We will text you a verification code to keep your account secure.",
    Protect_Factor_Email: "Send code by email.",
    Protect_VoiceFactor_Subtitle: "We will call you with a verification code to keep your account secure.",
    Protect_EmailFactor_Subtitle: "We will email you a verification code to keep your account secure.",
    Protect_voice_call_button: "Call My Phone",
    Protect_Email_Button: "Send Email",
    Protect_Factor_Text: "Text Code",
    Authentication_Factor_Resend_Code_Email_Text: "Check your spam folder or&nbsp;",
    Authentication_Factor_Resend_Code_Email: "resend the email.",
    Authentication_Email_Factor_Question: "<strong>Didn't get the email?</strong>",
    Authentication_Text_Factor_Question: "<strong>Didn't get the code?</strong>",
    SessionTimeOut: "Invalid token provided",
    Verification_Code: "Verification Code",
    Verification_Code_Expired_Header: "Verification Code Expired",
    Verification_Code_Expired_Error_Message: "We're sorry, your verification code expired.",
    Verify_your_Identity_Error_Note: "The verification code you entered is incorrect. Check the code and try again.",
    One_time_passcode_to_email: "Enter the verification code you received at {0}. This code expires in 5 minutes.",
    Resend_a_new_code_message: "Text again.",
    One_time_passcode_to_voice_call: "We called {0} with a verification code. This code expires in 5 minutes.",
    Card_Header_Error: "Incorrect Code",
    One_time_passcode_to_mobile_text: "We texted a verification code to {0}. This code expires in 5 minutes.",
    Enter_code_received_note: "Enter Verification Code",
    Send_another_voice_call_link_note: "Call again.",
    Resend_Voice_Call_Passcode_Message: "We called your phone again.",
    Resend_SMS_Passcode_Message: "We resent the text message.",
    Resend_Email_Passcode_Message: "We resent the email.",
    Called_Again: "Called Again",
    Text_Resent: "Text Resent",
    Email_Already_Resent: "Email Already Sent",
    Text_Already_Resent: "Text Already Sent",
    Already_Called_Again: "Already Called",
    Email_Already_Resent_Message: "If you didn't get the email, you can try again in 30 seconds.",
    Text_Already_Resent_Message: "If you didn't get the text, you can try again in 30 seconds.",
    Already_Called_Again_Message: "If you didn't get the call, you can try again in 30 seconds.",
    Resent_Error_Message: "Please wait 30 seconds",
    Verify_your_Identity_Error_Note_Email: "The verification code you entered is incorrect. Check the code you received and try again.",
    Resent_Email_Error_Message: "Please wait 5 seconds",
    Verify_page_link_Didnt_Didnt_get_the_call: "<strong>Didn't get a call?</strong>",
    InvalidPasscodeAnswer: "Invalid Passcode/Answer",
    Enter_Your_Verification_Code: "Enter your verification code.",
    Verify_Page_call_again: "Call again",
    Verify_page_link_call_diff_phone_number: "call a different phone number.",
    Go_Back: "Go Back",
    Unknown_Error_Screen_Msg: '<div style= "margin-bottom: 20px;">There was an error.</div>If you continue to have trouble, please call <span style="white-space: nowrap;">1-833-876-9333.</span>',
    ForgotPassword_Failed: "Something Went Wrong",
    Registration_ContactUs: "contact us.",
    EDD_Contact_EDD_EN: "https://edd.ca.gov/en/about_edd/contact_edd/",
    EDD_Contact_EDD_ES: "https://edd.ca.gov/es/about_edd/contact-edd-espanol/",
    Account_Locked_Content: "We locked your account after too many failed attempts to log in. <br/><br/> You can try again in 1 hour or reset your password.",
    Account_Locked: "Account Locked",
    Reset_Password_Title_Header: "Reset Your Password",
    Session_Timeout: "Session Timeout",
    Session_Timeout_Content: "Your session expired due to inactivity. Any unsaved information was lost."
  };

  // myedd-app/modules/c/navigation/navigation.js
  var Navigation = class extends LightningElement {
    constructor(...args) {
      super(...args);
      this.navbar = false;
      this.languageChosen = "en_US";
      this.label = labels_default;
      this.logo_large = "/resource/1794889337000/ca_images/EDDNextLogo.svg";
      this.logo_small = "/resource/1794889337000/ca_images/EDDNextLogo.svg";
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
  var __lwc_component_class_internal8 = registerComponent(Navigation, {
    tmpl: navigation_default2,
    sel: "c-navigation",
    apiVersion: 66
  });
  var navigation_default3 = __lwc_component_class_internal8;

  // myedd-app/modules/c/globalHeader/globalHeader.html
  var stc08 = {
    attrs: {
      "role": "banner"
    },
    key: 0
  };
  var stc15 = {
    key: 2
  };
  function tmpl9($api, $cmp, $slotset, $ctx) {
    const { c: api_custom_element, b: api_bind, h: api_element } = $api;
    const { _m0, _m1 } = $ctx;
    return [api_element("header", stc08, [$cmp.timerOn ? api_custom_element("c-scp-timer", scpTimer_default3, {
      props: {
        "count": $cmp.counter,
        "pageName": $cmp.pageName
      },
      key: 1
    }) : null, api_custom_element("c-alert-banner", alertBanner_default3, stc15), api_custom_element("c-utility-header", utilityHeader_default3, {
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
  var globalHeader_default2 = registerTemplate(tmpl9);
  tmpl9.stylesheets = [];
  tmpl9.stylesheetToken = "lwc-5dfrd4sgce";
  if (globalHeader_default) {
    tmpl9.stylesheets.push.apply(tmpl9.stylesheets, globalHeader_default);
  }
  if (empty_scoped_default) {
    tmpl9.stylesheets.push.apply(tmpl9.stylesheets, empty_scoped_default);
  }
  freezeTemplate(tmpl9);

  // myedd-app/modules/c/globalHeader/globalHeader.js
  var GlobalHeader = class extends LightningElement {
    constructor(...args) {
      super(...args);
      this.navbar = false;
      this.defaultLanguage = void 0;
      this._pageName = void 0;
      this.counter = void 0;
      this.showTimer = false;
    }
    /** A page that names itself asks the server how long its session timer runs. */
    get pageName() {
      return this._pageName;
    }
    set pageName(v) {
      this._pageName = v;
      if (!this.hasPageName) return;
      sessionTimerDetails({
        compName: v
      }).then((data) => {
        if (data && data.Timer_Counter__c != null && String(data.Timer_Counter__c).length !== 0) {
          this.counter = parseInt(data.Timer_Counter__c, 10);
          this.showTimer = true;
        }
      }).catch(() => {
      });
    }
    get hasPageName() {
      return this._pageName != null && this._pageName !== "" && this._pageName.trim().length > 0;
    }
    get timerOn() {
      return this.hasPageName && this.showTimer;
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
        config: 3
      }
    },
    fields: ["_pageName", "counter", "showTimer"]
  });
  var __lwc_component_class_internal9 = registerComponent(GlobalHeader, {
    tmpl: globalHeader_default2,
    sel: "c-global-header",
    apiVersion: 66
  });
  var globalHeader_default3 = __lwc_component_class_internal9;

  // myedd-app/modules/c/card/card.css
  function stylesheet8(token, useActualHostSelector, useNativeDirPseudoclass) {
    var shadowSelector = token ? "[" + token + "]" : "";
    var hostSelector = token ? "[" + token + "-host]" : "";
    var suffixToken = token ? "-" + token : "";
    return [useActualHostSelector ? ":host {" : hostSelector + " {", "--edd-primary-color: #046B99;--edd-default-font-color: #333333;--edd-primary-font-color: #FFFFFF;--edd-default-font-size: 20px;--edd-default-font-family: 'Public Sans', sans-serif;--edd-danger-color: #D24532;--edd-input-focus-color: #9746FF;--edd-secondary-button-color: #555555;--edd-understated-color: #E1F2F7;--edd-success-color: #16872E;--edd-warning-color: #FDB81E;--edd-btn-default-border-color: #555555;--edd-hover-color: #B55E00;--edd-secondary-font-family: 'Bree Serif', sans-serif;--edd-default-letter-spacing: 0.3px;--edd-default-line-height: 30px;--edd-default-line-height-mobile: 30px;}*", shadowSelector, " {font-family: var(--edd-default-font-family);font-size: var(--edd-default-font-size);color: var(--edd-default-font-color);line-height: var(--edd-default-line-height);letter-spacing: var(--edd-default-letter-spacing);}.container-fluid", shadowSelector, " {background-color: #ffffff;}.edd-form-information", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .edd-mr-bottom-header", shadowSelector, " {margin-bottom: 30px;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 45px;}.edd-mr-top-bottom", shadowSelector, " {margin-top: 30px !important;margin-bottom: 30px !important;}h1", shadowSelector, ",h2", shadowSelector, ",h3", shadowSelector, ",h4", shadowSelector, ",h5", shadowSelector, ",h6", shadowSelector, ",button", shadowSelector, ",button", shadowSelector, " label", shadowSelector, " {font-family: var(--edd-secondary-font-family);}button", shadowSelector, " label", shadowSelector, " {color: var(--edd-primary-font-color);font-weight: normal;}a", shadowSelector, " {color: var(--edd-primary-color);background-image: -webkit-linear-gradient(right, var(--edd-primary-color) 50%, transparent 50%);background-image: -moz-linear-gradient(right, var(--edd-primary-color) 50%, transparent 50%);background-image: linear-gradient(to right, var(--edd-primary-color) 50%, transparent 50%);background-repeat: repeat-x;background-size: 2px 1px;background-position: center bottom 4%;background-origin: padding-box;text-decoration: none !important;}.form-select", shadowSelector, " {background-image: url('/sfsites/c/resource/ca_icons/caret-down-solid.svg') !important;}.white-background", shadowSelector, " {background-color: #fff;}.white-text", shadowSelector, " {color: #fff;}.edd-required", shadowSelector, " {color: var(--edd-danger-color);font-weight: bold;font-size: 20px;line-height: unset;}.form-group", shadowSelector, " {margin-bottom: unset;}.left-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0 0 28px;}.center-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0 0 20px;}.edd-form", shadowSelector, " .edd-link-bottom", shadowSelector, " {padding: 0 0 35px;}.edd-body", shadowSelector, " {min-height: 600px;}.required-label", shadowSelector, " {color: var(--edd-danger-color) !important;font-weight: bold;}.slds-form-element__help", shadowSelector, ",.slds-form-element__helper", shadowSelector, " {--bs-text-opacity: 1;color: rgba(var(--bs-danger-rgb), var(--bs-text-opacity)) !important;font-family: var(--edd-default-font-family) !important;font-size: var(--edd-default-font-size) !important;}input:not([type='checkbox'], [type='radio'])", shadowSelector, ",select", shadowSelector, " {height: 60px;border-radius: 15px;border-color: #888888;border: 1px solid #888888;margin-bottom: 8px;margin-top: 8px;}.form-control:focus", shadowSelector, ",.form-select:focus", shadowSelector, " {box-shadow: unset !important;}input:focus", shadowSelector, ",.edd-input:focus", shadowSelector, " {border: 2px solid #9746FF;outline: unset !important;}.edd-btn:focus", shadowSelector, " {}.edd-password-toggle", shadowSelector, " {float: right;font-size: 20px;cursor: pointer;display: flex;align-items: center;justify-content: unset;position: relative;width: 79px;color: #006892;line-height: 18px;}.ca-gov-icon-eye", shadowSelector, ':before {content: "\\e91f";color: #006892;font-size: 30px;line-height: 45px;}.ca-gov-icon-eye-slash', shadowSelector, " {color: #006892;font-size: 30px;}.card-default", shadowSelector, " {background-color: var(--edd-default-color);}.card-understated", shadowSelector, " {background-color: var(--edd-understated-color);}.card-error", shadowSelector, " {background-color: var(--edd-danger-color);color: white !important;}.card-success", shadowSelector, " {background-color: var(--edd-success-color);color: white !important;}.card-primary", shadowSelector, " {background-color: var(--edd-primary-color);color: white !important;}.card-warning", shadowSelector, " {background-color: var(--edd-warning-color);color: #333333 !important;}.card-understated2", shadowSelector, " {background-color: var(--edd-understated-color);}.card-style", shadowSelector, " {min-height: 2.625rem;font-size: 16px;padding-top: 0.5em;}.card-body", shadowSelector, " {font-size: 16px;}.card-default-border", shadowSelector, " {border-color: var(--edd-default-color);}.card-understated-border", shadowSelector, " {border-color: var(--edd-understated-color);}.card-error-border", shadowSelector, " {border-color: var(--edd-danger-color);}.card-success-border", shadowSelector, " {border-color: var(--edd-success-color);}.card-primary-border", shadowSelector, " {border-color: #17A2B8;}.card-warning-border", shadowSelector, " {border-color: var(--edd-warning-color);}.card-understated2-border", shadowSelector, " {border-color: var(--edd-understated-color);}.padding-after-icon", shadowSelector, " {padding-right: 0.5rem;}.edd-btn", shadowSelector, " {border-radius: 15px;min-height: 60px;padding: 15px 22px;}.edd-btn", shadowSelector, ",.edd-btn-large", shadowSelector, " {width: 100%;font-size: 21px;}.btn:focus", shadowSelector, " {border: none;}.edd-btn-primary", shadowSelector, " {color: var(--edd-primary-font-color);background-color: var(--edd-primary-color);border: 1px solid var(--edd-primary-color);}.edd-btn-primary:hover", shadowSelector, " {color: #fff;background-color: #035376;border: 1px solid #035376;}.edd-btn-secondary", shadowSelector, " {color: var(--edd-secondary-button-color);background-color: whitesmoke;border: 1px solid var(--edd-secondary-button-color);}.edd-btn-secondary:hover", shadowSelector, " {color: #02374e;background-color: #fff;border: 1px solid#000;}button", shadowSelector, " .edd-icon", shadowSelector, " {color: #ffff;font-size: 30px !important;padding-right: 13px;}.valid", shadowSelector, ",.valid", shadowSelector, " i", shadowSelector, ",.valid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-success-color);}.invalid", shadowSelector, ",.invalid", shadowSelector, " i", shadowSelector, ",.invalid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-danger-color);}@media only screen and (min-width : 300px) {.left-div-form", shadowSelector, " {margin: 31px 0 50px;}.bottom-footer", shadowSelector, " {text-align: center;}}@media only screen and (max-width : 400px) {.edd-btn", shadowSelector, " label", shadowSelector, " {word-break: break-word;}}@media only screen and (min-width : 768px) {.left-div-form", shadowSelector, " {margin: 42px 0 50px;}.edd-btn", shadowSelector, " {min-width: 8.125rem;width: auto;}.edd-btn-large", shadowSelector, " {min-height: 44px;height: auto;min-width: 220px;width: auto;}.bottom-footer", shadowSelector, " {text-align: start;}.help-links", shadowSelector, " li", shadowSelector, " {padding-right: 30px;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-right: 1rem !important;margin-bottom: 0.5rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-left: 1rem !important;margin-bottom: 0.5rem !important;}}@media only screen and (min-width : 1200px) {.button-style", shadowSelector, " {width: 30%;}.left-div-form", shadowSelector, " {margin: 40px 0 50px;}.w-max-content", shadowSelector, " {width: max-content;}}@media only screen and (min-width : 1440px) {.button-style", shadowSelector, " {width: 30%;}.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 9.5em 0em !important;}.left-div-form", shadowSelector, " {margin: 40px 0 50px;}ul.navbar-nav", shadowSelector, " li", shadowSelector, " {padding: 0em 2em 0em 2em;}.nav-icon", shadowSelector, " {font-size: 32px;}}@media screen and (max-width : 1680px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 8.4em 0em !important;}}@media screen and (max-width : 1440px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 5.5em 0em !important;}}@media screen and (max-width : 1366px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 4.5em 0em !important;}}@media screen and (max-width : 1280px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 1em 0em !important;}}@media screen and (max-width : 768px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0px 28px 0px 28px !important;}.help-links", shadowSelector, " {text-align: center;}.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, "::after {content: '|';padding: 5px;color: #fff;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 35px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 25px;}}@media screen and (min-width : 769px) {.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 45px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .language-link-div.edd-mr-bottom", shadowSelector, " {margin-bottom: 26px;}}@media only screen and (width:768px) {.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, "::after {content: '';}}input", shadowSelector, "::-ms-reveal {display: none;}.message-header", shadowSelector, " {font-size: 28.8px;}.message-body", shadowSelector, " {line-height: 40px;letter-spacing: 0.3px;}.edd-input-error", shadowSelector, " {box-sizing: border-box;border: 2px solid var(--edd-danger-color) !important;}@media only screen and (width:768px) {", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 18px !important;}}", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 20px !important;--lwc-heightInput: 60px !important;--slds-c-input-radius-border: 15px !important;--slds-c-input-color-border: #888888 !important;--lwc-colorBorderError: var(--edd-danger-color) !important;}", useActualHostSelector ? ":host .selectQuestion-combo" : hostSelector + " .selectQuestion-combo", shadowSelector, " {--slds-c-input-shadow: unset !important;}.icon-bgcolor", shadowSelector, " {background-color: #daa520;}.iconspace", shadowSelector, " {padding-right: 5px;}.pt-30", shadowSelector, " {padding-top: 30px;}.ft-inherit", shadowSelector, " {font-size: inherit;line-height: inherit;letter-spacing: inherit;}h1", shadowSelector, " {font-size: 36px;line-height: 44px;letter-spacing: 0.3px;}.help-text", shadowSelector, ",.intro-text", shadowSelector, ",.help-text", shadowSelector, ">*", shadowSelector, ",.intro-text", shadowSelector, ">*", shadowSelector, " {font-size: 24px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ",.body-text", shadowSelector, ",.body-text", shadowSelector, ">*", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}button", shadowSelector, ",button", shadowSelector, " label", shadowSelector, " {font-size: 21px;line-height: 26px;letter-spacing: 0.7px;}.req-text", shadowSelector, ",.req-text", shadowSelector, " *", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}@media only screen and (max-width : 769px) {h1", shadowSelector, " {font-size: 32px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ", .help-text", shadowSelector, ", .intro-text", shadowSelector, ", .body-text", shadowSelector, ", .help-text", shadowSelector, ">*", shadowSelector, ", .intro-text", shadowSelector, ">*", shadowSelector, ", .body-text", shadowSelector, ">*", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.1px;}.edd-grp-btn-bottom", shadowSelector, " {margin-bottom: 1rem;}}.form-control-label", shadowSelector, " {line-height: 30px;}.text-danger", shadowSelector, " {color: #D24532 !important;line-height: 24px;}.skip-link", shadowSelector, " {position: absolute;top: -2px;z-index: 9999;font-size: 15px;margin-left: 10px;background: #fffbfb;border-bottom-right-radius: 5px;padding: 0 8px;left: 50% !important;transform: translate(-50%, -100%);clip: unset;border-bottom-left-radius: 5px;}.skip-link:focus", shadowSelector, " {transform: translate(-50%, 0%);}.skip-link:hover", shadowSelector, " {color: var(--edd-default-font-color);text-decoration: underline !important;}h1:focus-visible", shadowSelector, " {outline: unset;}.main-content", shadowSelector, ' {min-height: unset;}[type="checkbox"]:not(:checked)', shadowSelector, ',[type="checkbox"]:checked', shadowSelector, ' {position: absolute;left: -9999px;}[type="checkbox"]:not(:checked)', shadowSelector, "+label", shadowSelector, ',[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, ' {display: inline-block;margin-left: 0.5rem;}[type="checkbox"]:not(:checked)', shadowSelector, "+label", shadowSelector, ':before,[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, `:before {content: '';position: absolute;left: 0px;top: 7px;width: 25px;height: 25px;border: 2px solid #888888;background: #ffffff;border-radius: 2px;box-shadow: inset 0 1px 3px rgba(0, 0, 0, .1);}[type="checkbox"]:not(:checked)`, shadowSelector, "+label", shadowSelector, ':after,[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, `:after {content: '';position: absolute;top: 9px;left: 8px;font-size: 20px;line-height: 1.2;color: #0070D2;transition: all .2s;font-weight: bold;transform: rotate(45deg) !important;height: 15px;width: 9px;border-bottom: 4px solid #0070D2;border-right: 4px solid #0070D2;}[type="checkbox"]:not(:checked)`, shadowSelector, "+label", shadowSelector, ':after {opacity: 0;transform: scale(0);}[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, ':after {opacity: 1;transform: scale(1);}[type="checkbox"]:disabled:not(:checked)', shadowSelector, "+label", shadowSelector, ':before,[type="checkbox"]:disabled:checked', shadowSelector, "+label", shadowSelector, ':before {box-shadow: none;border-color: #888888;background-color: #dddddd;}[type="checkbox"]:disabled:checked', shadowSelector, "+label", shadowSelector, ':after {color: #999999;}[type="checkbox"]:disabled', shadowSelector, "+label", shadowSelector, " {color: #aaaaaa;}.noBottomMargin", shadowSelector, " {margin-bottom: 0 !important;}.card-error", shadowSelector, " h2", shadowSelector, ">*", shadowSelector, " {color: white !important;}.card-success", shadowSelector, " h2", shadowSelector, ">*", shadowSelector, " {color: white !important;}.ca-gov-icon-info-line", shadowSelector, " {top: unset;}.card", shadowSelector, " h2", shadowSelector, " {display: flex;align-items: center;margin: 0;}.card-warning", shadowSelector, " i", shadowSelector, " {top: 3px;position: relative;}h2", shadowSelector, " {font-family: var(--card-header-font-family, 'Public Sans') !important;font-weight: var(--card-header-font-weight, bolder) !important;font-size: var(--card-header-font-size, 22px) !important;line-height: var(--card-header-line-height, 30px) !important;letter-spacing: var(--card-header-letter-spacing, 0.3px) !important;color: #3E3E3C !important;}.ca-gov-icon-info-line", shadowSelector, " {transform: rotate(180deg);display: inline-block;position: relative;top: 2px;left: -10px;}.ca-gov-icon-check-line", shadowSelector, ":before {font-size: 30px;position: relative;top: 3px;}.ca-gov-icon-info-line", shadowSelector, ":before {height: 28px;width: 28px;font-size: 28.45px;position: relative;top: 1px;}.card-body", shadowSelector, " {line-height: var(--card-body-line-height, 30px);padding: var(--lwc-spacingMedium, 1rem) !important;}.card-body-text", shadowSelector, " {font-family: var(--card-body-font-family, var(--edd-default-font-family));font-weight: var(--card-body-font-weight, 400);font-size: var(--card-body-font-size, var(--edd-default-font-size));line-height: var(--card-body-line-height, var(--edd-default-line-height));letter-spacing: var(--card-body-letter-spacing, var(--edd-default-letter-spacing));}.card-title-text", shadowSelector, " {font-family: var(--card-header-font-family, var(--edd-default-font-family));font-size: var(--card-header-font-size, var(--edd-default-font-size));line-height: var(--card-header-line-height, var(--edd-default-line-height));letter-spacing: var(--card-header-letter-spacing, var(--edd-default-letter-spacing));}.card", shadowSelector, " {box-sizing: border-box;width: 100%;}@media only screen and (min-width : 768px) {.card-style", shadowSelector, " {width: 100%;min-height: 60px;display: flex;align-items: center;}.card-body", shadowSelector, " {width: 100%;}.h2", shadowSelector, " {font-family: 'Public Sans' !important;font-weight: bolder !important;font-size: 24px !important;line-height: 30px !important;letter-spacing: 0.3px !important;}.card", shadowSelector, " h2", shadowSelector, " {padding: 0 !important;}.card", shadowSelector, " h2", shadowSelector, ", .card-title-text", shadowSelector, " {font-weight: var(--card-header-font-weight, normal) !important;font-size: var(--card-header-font-size, 24px) !important;}}@media only screen and (max-width : 768px) {.card-style", shadowSelector, " {width: 100%;min-height: 60px;}.card-body", shadowSelector, " {width: 100%;}.slds-rich-text-editor__output", shadowSelector, ", .card-body", shadowSelector, " span", shadowSelector, " {font-size: 20px !important;line-height: 30px !important;letter-spacing: 0.1px !important;}.card", shadowSelector, " h2", shadowSelector, ", .card-title-text", shadowSelector, " {font-weight: var(--card-header-font-weight, normal) !important;font-size: var(--card-header-font-size-mobile, 22px) !important;}.ca-gov-icon-check-line", shadowSelector, ":before {font-size: 26px;position: relative;top: 3px;}.ca-gov-icon-info-line", shadowSelector, ":before {height: 24px;width: 24px;font-size: 24.66px;position: relative;top: 1px;}.card-style", shadowSelector, " span", shadowSelector, " {position: relative;top: 2px;}}"].join("");
  }
  var card_default = [stylesheet8];

  // myedd-app/modules/c/card/card.html
  var $fragment16 = parseFragment`<div${"c0"}${2}><h2${"a1:id"}${3}><span${"c2"} aria-hidden="true"${2}></span><span class="card-title-text${0}"${2}>${"t4"}</span></h2></div>`;
  var $fragment24 = parseFragment`<a href="javascript:void(0)"${3}>${"t1"}</a>`;
  var stc09 = {
    "card-body": true,
    "slds-p-around_medium": true
  };
  var stc16 = {
    "card-body-text": true
  };
  function tmpl10($api, $cmp, $slotset, $ctx) {
    const { ncls: api_normalize_class_name, gid: api_scoped_id, d: api_dynamic_text, sp: api_static_part, st: api_static_fragment, c: api_custom_element, b: api_bind, h: api_element } = $api;
    const { _m0, _m1 } = $ctx;
    return [api_element("div", {
      className: api_normalize_class_name($cmp.card),
      attrs: {
        "data-id": $cmp.computedScrollId,
        "tabindex": "-1"
      },
      key: 0
    }, [api_static_fragment($fragment16, 2, [api_static_part(0, {
      className: api_normalize_class_name($cmp.cardClassList)
    }, null), api_static_part(1, {
      attrs: {
        "id": api_scoped_id("cardTitle")
      }
    }, null), api_static_part(2, {
      className: api_normalize_class_name($cmp.icon)
    }, null), api_static_part(4, null, api_dynamic_text($cmp.header))]), api_element("div", {
      classMap: stc09,
      attrs: {
        "id": api_scoped_id("cardBody")
      },
      key: 3
    }, [$cmp.containsLink ? api_custom_element("lightning-formatted-rich-text", formattedRichText_default3, {
      props: {
        "value": $cmp.link.warningLabelPrefix,
        "disableLinkify": true
      },
      key: 4
    }) : null, $cmp.containsLink ? api_static_fragment($fragment24, 6, [api_static_part(0, {
      on: _m1 || ($ctx._m1 = {
        "click": api_bind($cmp.redirectToVerification)
      })
    }, null), api_static_part(1, null, api_dynamic_text($cmp.link.warningLinkLabel))]) : null, $cmp.containsLink ? api_custom_element("lightning-formatted-rich-text", formattedRichText_default3, {
      props: {
        "value": $cmp.link.warningLabelSuffix,
        "disableLinkify": true
      },
      key: 7
    }) : null, !$cmp.containsLink ? api_custom_element("lightning-formatted-rich-text", formattedRichText_default3, {
      classMap: stc16,
      props: {
        "value": $cmp.body,
        "disableLinkify": true
      },
      key: 8
    }) : null])])];
  }
  var card_default2 = registerTemplate(tmpl10);
  tmpl10.stylesheets = [];
  tmpl10.stylesheetToken = "lwc-1pqcgstvldp";
  if (card_default) {
    tmpl10.stylesheets.push.apply(tmpl10.stylesheets, card_default);
  }
  if (empty_scoped_default) {
    tmpl10.stylesheets.push.apply(tmpl10.stylesheets, empty_scoped_default);
  }
  freezeTemplate(tmpl10);

  // myedd-app/modules/c/card/card.js
  var CARD_TYPES = {
    default: "card-default",
    understated: "card-understated",
    error: "card-error",
    success: "card-success",
    warning: "card-warning",
    understated2: "card-understated2"
  };
  var Card = class extends LightningElement {
    constructor(...args) {
      super(...args);
      this.type = void 0;
      this.header = void 0;
      this.body = void 0;
      this.enableAutoScroll = false;
      this.link = {
        warningLabelPrefix: "",
        warningLabelSuffix: "",
        warningLinkLabel: "",
        linkURL: ""
      };
      this.cardClassList = void 0;
      this.icon = void 0;
      this.card = void 0;
      this.containsLink = false;
      this.label = {
        Homepage_Warning_Header: labels_default.Homepage_Warning_Header
      };
    }
    // The look is fixed when the card is made; a later change of type does not redraw it.
    connectedCallback() {
      if (this.header === this.label.Homepage_Warning_Header) this.containsLink = true;
      if (CARD_TYPES[this.type] == null) return;
      this.cardClassList = "card-style slds-p-around_medium " + CARD_TYPES[this.type];
      if (this.type === "default") this.card = "card card-default-border";
      else if (this.type === "understated") this.card = "card card-understated-border";
      else if (this.type === "error") {
        this.icon = "ca-gov-icon-info-line padding-after-icon";
        this.card = "card card-error-border";
      } else if (this.type === "success") {
        this.icon = "ca-gov-icon-check-line padding-after-icon";
        this.card = "card card-success-border";
      } else if (this.type === "warning") {
        this.icon = "ca-gov-icon-warning-triangle padding-after-icon";
        this.card = "card card-warning-border";
      } else if (this.type === "understated2") this.card = "card card-understated2-border";
    }
    renderedCallback() {
      if (!this.enableAutoScroll) return;
      const card = this.template.querySelector('[data-id="errorCard"]');
      if (card) card.scrollIntoView({
        behaivor: "smooth",
        block: "center"
      });
    }
    // The "Verify Your Identity" card links to the identity step the visitor is at.
    redirectToVerification() {
      getSocureStatus().then((status) => {
        if (this.link.linkURL.indexOf("=") <= 0) return;
        const language = this.link.linkURL.split("=")[1];
        if (!status) openSitePage("/s/?language=" + language);
        if (status.Status__c === "Accepted") openSitePage("/s/scpidverified?language=" + language);
        else if (status.Status__c === "In-progress") openSitePage("/s/idpcontactprofileverification?language=" + language);
        else openSitePage("/s/?language=" + language);
      });
    }
    get computedScrollId() {
      return this.enableAutoScroll ? "errorCard" : null;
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
      },
      enableAutoScroll: {
        config: 0
      },
      link: {
        config: 0
      }
    },
    fields: ["cardClassList", "icon", "card", "containsLink", "label"]
  });
  var __lwc_component_class_internal10 = registerComponent(Card, {
    tmpl: card_default2,
    sel: "c-card",
    apiVersion: 66
  });
  var card_default3 = __lwc_component_class_internal10;

  // myedd-app/modules/c/inputEmail/inputEmail.css
  function stylesheet9(token, useActualHostSelector, useNativeDirPseudoclass) {
    var shadowSelector = token ? "[" + token + "]" : "";
    var hostSelector = token ? "[" + token + "-host]" : "";
    var suffixToken = token ? "-" + token : "";
    return [useActualHostSelector ? ":host {" : hostSelector + " {", "--edd-primary-color: #046B99;--edd-default-font-color: #333333;--edd-primary-font-color: #FFFFFF;--edd-default-font-size: 20px;--edd-default-font-family: 'Public Sans', sans-serif;--edd-danger-color: #D24532;--edd-input-focus-color: #9746FF;--edd-secondary-button-color: #555555;--edd-understated-color: #E1F2F7;--edd-success-color: #16872E;--edd-warning-color: #FDB81E;--edd-btn-default-border-color: #555555;--edd-hover-color: #B55E00;--edd-secondary-font-family: 'Bree Serif', sans-serif;--edd-default-letter-spacing: 0.3px;--edd-default-line-height: 30px;--edd-default-line-height-mobile: 30px;}*", shadowSelector, " {font-family: var(--edd-default-font-family);font-size: var(--edd-default-font-size);color: var(--edd-default-font-color);line-height: var(--edd-default-line-height);letter-spacing: var(--edd-default-letter-spacing);}.container-fluid", shadowSelector, " {background-color: #ffffff;}.edd-form-information", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .edd-mr-bottom-header", shadowSelector, " {margin-bottom: 30px;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 45px;}.edd-mr-top-bottom", shadowSelector, " {margin-top: 30px !important;margin-bottom: 30px !important;}h1", shadowSelector, ",h2", shadowSelector, ",h3", shadowSelector, ",h4", shadowSelector, ",h5", shadowSelector, ",h6", shadowSelector, ",button", shadowSelector, ",button", shadowSelector, " label", shadowSelector, " {font-family: var(--edd-secondary-font-family);}button", shadowSelector, " label", shadowSelector, " {color: var(--edd-primary-font-color);font-weight: normal;}a", shadowSelector, " {color: var(--edd-primary-color);background-image: -webkit-linear-gradient(right, var(--edd-primary-color) 50%, transparent 50%);background-image: -moz-linear-gradient(right, var(--edd-primary-color) 50%, transparent 50%);background-image: linear-gradient(to right, var(--edd-primary-color) 50%, transparent 50%);background-repeat: repeat-x;background-size: 2px 1px;background-position: center bottom 4%;background-origin: padding-box;text-decoration: none !important;}.form-select", shadowSelector, " {background-image: url('/sfsites/c/resource/ca_icons/caret-down-solid.svg') !important;}.white-background", shadowSelector, " {background-color: #fff;}.white-text", shadowSelector, " {color: #fff;}.edd-required", shadowSelector, " {color: var(--edd-danger-color);font-weight: bold;font-size: 20px;line-height: unset;}.form-group", shadowSelector, " {margin-bottom: unset;}.left-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0 0 28px;}.center-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0 0 20px;}.edd-form", shadowSelector, " .edd-link-bottom", shadowSelector, " {padding: 0 0 35px;}.edd-body", shadowSelector, " {min-height: 600px;}.required-label", shadowSelector, " {color: var(--edd-danger-color) !important;font-weight: bold;}.slds-form-element__help", shadowSelector, ",.slds-form-element__helper", shadowSelector, " {--bs-text-opacity: 1;color: rgba(var(--bs-danger-rgb), var(--bs-text-opacity)) !important;font-family: var(--edd-default-font-family) !important;font-size: var(--edd-default-font-size) !important;}input:not([type='checkbox'], [type='radio'])", shadowSelector, ",select", shadowSelector, " {height: 60px;border-radius: 15px;border-color: #888888;border: 1px solid #888888;margin-bottom: 8px;margin-top: 8px;}.form-control:focus", shadowSelector, ",.form-select:focus", shadowSelector, " {box-shadow: unset !important;}input:focus", shadowSelector, ",.edd-input:focus", shadowSelector, " {border: 2px solid #9746FF;outline: unset !important;}.edd-btn:focus", shadowSelector, " {}.edd-password-toggle", shadowSelector, " {float: right;font-size: 20px;cursor: pointer;display: flex;align-items: center;justify-content: unset;position: relative;width: 79px;color: #006892;line-height: 18px;}.ca-gov-icon-eye", shadowSelector, ':before {content: "\\e91f";color: #006892;font-size: 30px;line-height: 45px;}.ca-gov-icon-eye-slash', shadowSelector, " {color: #006892;font-size: 30px;}.card-default", shadowSelector, " {background-color: var(--edd-default-color);}.card-understated", shadowSelector, " {background-color: var(--edd-understated-color);}.card-error", shadowSelector, " {background-color: var(--edd-danger-color);color: white !important;}.card-success", shadowSelector, " {background-color: var(--edd-success-color);color: white !important;}.card-primary", shadowSelector, " {background-color: var(--edd-primary-color);color: white !important;}.card-warning", shadowSelector, " {background-color: var(--edd-warning-color);color: #333333 !important;}.card-understated2", shadowSelector, " {background-color: var(--edd-understated-color);}.card-style", shadowSelector, " {min-height: 2.625rem;font-size: 16px;padding-top: 0.5em;}.card-body", shadowSelector, " {font-size: 16px;}.card-default-border", shadowSelector, " {border-color: var(--edd-default-color);}.card-understated-border", shadowSelector, " {border-color: var(--edd-understated-color);}.card-error-border", shadowSelector, " {border-color: var(--edd-danger-color);}.card-success-border", shadowSelector, " {border-color: var(--edd-success-color);}.card-primary-border", shadowSelector, " {border-color: #17A2B8;}.card-warning-border", shadowSelector, " {border-color: var(--edd-warning-color);}.card-understated2-border", shadowSelector, " {border-color: var(--edd-understated-color);}.padding-after-icon", shadowSelector, " {padding-right: 0.5rem;}.edd-btn", shadowSelector, " {border-radius: 15px;min-height: 60px;padding: 15px 22px;}.edd-btn", shadowSelector, ",.edd-btn-large", shadowSelector, " {width: 100%;font-size: 21px;}.btn:focus", shadowSelector, " {border: none;}.edd-btn-primary", shadowSelector, " {color: var(--edd-primary-font-color);background-color: var(--edd-primary-color);border: 1px solid var(--edd-primary-color);}.edd-btn-primary:hover", shadowSelector, " {color: #fff;background-color: #035376;border: 1px solid #035376;}.edd-btn-secondary", shadowSelector, " {color: var(--edd-secondary-button-color);background-color: whitesmoke;border: 1px solid var(--edd-secondary-button-color);}.edd-btn-secondary:hover", shadowSelector, " {color: #02374e;background-color: #fff;border: 1px solid#000;}button", shadowSelector, " .edd-icon", shadowSelector, " {color: #ffff;font-size: 30px !important;padding-right: 13px;}.valid", shadowSelector, ",.valid", shadowSelector, " i", shadowSelector, ",.valid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-success-color);}.invalid", shadowSelector, ",.invalid", shadowSelector, " i", shadowSelector, ",.invalid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-danger-color);}@media only screen and (min-width : 300px) {.left-div-form", shadowSelector, " {margin: 31px 0 50px;}.bottom-footer", shadowSelector, " {text-align: center;}}@media only screen and (max-width : 400px) {.edd-btn", shadowSelector, " label", shadowSelector, " {word-break: break-word;}}@media only screen and (min-width : 768px) {.left-div-form", shadowSelector, " {margin: 42px 0 50px;}.edd-btn", shadowSelector, " {min-width: 8.125rem;width: auto;}.edd-btn-large", shadowSelector, " {min-height: 44px;height: auto;min-width: 220px;width: auto;}.bottom-footer", shadowSelector, " {text-align: start;}.help-links", shadowSelector, " li", shadowSelector, " {padding-right: 30px;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-right: 1rem !important;margin-bottom: 0.5rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-left: 1rem !important;margin-bottom: 0.5rem !important;}}@media only screen and (min-width : 1200px) {.button-style", shadowSelector, " {width: 30%;}.left-div-form", shadowSelector, " {margin: 40px 0 50px;}.w-max-content", shadowSelector, " {width: max-content;}}@media only screen and (min-width : 1440px) {.button-style", shadowSelector, " {width: 30%;}.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 9.5em 0em !important;}.left-div-form", shadowSelector, " {margin: 40px 0 50px;}ul.navbar-nav", shadowSelector, " li", shadowSelector, " {padding: 0em 2em 0em 2em;}.nav-icon", shadowSelector, " {font-size: 32px;}}@media screen and (max-width : 1680px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 8.4em 0em !important;}}@media screen and (max-width : 1440px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 5.5em 0em !important;}}@media screen and (max-width : 1366px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 4.5em 0em !important;}}@media screen and (max-width : 1280px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 1em 0em !important;}}@media screen and (max-width : 768px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0px 28px 0px 28px !important;}.help-links", shadowSelector, " {text-align: center;}.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, "::after {content: '|';padding: 5px;color: #fff;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 35px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 25px;}}@media screen and (min-width : 769px) {.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 45px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .language-link-div.edd-mr-bottom", shadowSelector, " {margin-bottom: 26px;}}@media only screen and (width:768px) {.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, "::after {content: '';}}input", shadowSelector, "::-ms-reveal {display: none;}.message-header", shadowSelector, " {font-size: 28.8px;}.message-body", shadowSelector, " {line-height: 40px;letter-spacing: 0.3px;}.edd-input-error", shadowSelector, " {box-sizing: border-box;border: 2px solid var(--edd-danger-color) !important;}@media only screen and (width:768px) {", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 18px !important;}}", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 20px !important;--lwc-heightInput: 60px !important;--slds-c-input-radius-border: 15px !important;--slds-c-input-color-border: #888888 !important;--lwc-colorBorderError: var(--edd-danger-color) !important;}", useActualHostSelector ? ":host .selectQuestion-combo" : hostSelector + " .selectQuestion-combo", shadowSelector, " {--slds-c-input-shadow: unset !important;}.icon-bgcolor", shadowSelector, " {background-color: #daa520;}.iconspace", shadowSelector, " {padding-right: 5px;}.pt-30", shadowSelector, " {padding-top: 30px;}.ft-inherit", shadowSelector, " {font-size: inherit;line-height: inherit;letter-spacing: inherit;}h1", shadowSelector, " {font-size: 36px;line-height: 44px;letter-spacing: 0.3px;}.help-text", shadowSelector, ",.intro-text", shadowSelector, ",.help-text", shadowSelector, ">*", shadowSelector, ",.intro-text", shadowSelector, ">*", shadowSelector, " {font-size: 24px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ",.body-text", shadowSelector, ",.body-text", shadowSelector, ">*", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}button", shadowSelector, ",button", shadowSelector, " label", shadowSelector, " {font-size: 21px;line-height: 26px;letter-spacing: 0.7px;}.req-text", shadowSelector, ",.req-text", shadowSelector, " *", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}@media only screen and (max-width : 769px) {h1", shadowSelector, " {font-size: 32px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ", .help-text", shadowSelector, ", .intro-text", shadowSelector, ", .body-text", shadowSelector, ", .help-text", shadowSelector, ">*", shadowSelector, ", .intro-text", shadowSelector, ">*", shadowSelector, ", .body-text", shadowSelector, ">*", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.1px;}.edd-grp-btn-bottom", shadowSelector, " {margin-bottom: 1rem;}}.form-control-label", shadowSelector, " {line-height: 30px;}.text-danger", shadowSelector, " {color: #D24532 !important;line-height: 24px;}.skip-link", shadowSelector, " {position: absolute;top: -2px;z-index: 9999;font-size: 15px;margin-left: 10px;background: #fffbfb;border-bottom-right-radius: 5px;padding: 0 8px;left: 50% !important;transform: translate(-50%, -100%);clip: unset;border-bottom-left-radius: 5px;}.skip-link:focus", shadowSelector, " {transform: translate(-50%, 0%);}.skip-link:hover", shadowSelector, " {color: var(--edd-default-font-color);text-decoration: underline !important;}h1:focus-visible", shadowSelector, " {outline: unset;}.main-content", shadowSelector, ' {min-height: unset;}[type="checkbox"]:not(:checked)', shadowSelector, ',[type="checkbox"]:checked', shadowSelector, ' {position: absolute;left: -9999px;}[type="checkbox"]:not(:checked)', shadowSelector, "+label", shadowSelector, ',[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, ' {display: inline-block;margin-left: 0.5rem;}[type="checkbox"]:not(:checked)', shadowSelector, "+label", shadowSelector, ':before,[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, `:before {content: '';position: absolute;left: 0px;top: 7px;width: 25px;height: 25px;border: 2px solid #888888;background: #ffffff;border-radius: 2px;box-shadow: inset 0 1px 3px rgba(0, 0, 0, .1);}[type="checkbox"]:not(:checked)`, shadowSelector, "+label", shadowSelector, ':after,[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, `:after {content: '';position: absolute;top: 9px;left: 8px;font-size: 20px;line-height: 1.2;color: #0070D2;transition: all .2s;font-weight: bold;transform: rotate(45deg) !important;height: 15px;width: 9px;border-bottom: 4px solid #0070D2;border-right: 4px solid #0070D2;}[type="checkbox"]:not(:checked)`, shadowSelector, "+label", shadowSelector, ':after {opacity: 0;transform: scale(0);}[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, ':after {opacity: 1;transform: scale(1);}[type="checkbox"]:disabled:not(:checked)', shadowSelector, "+label", shadowSelector, ':before,[type="checkbox"]:disabled:checked', shadowSelector, "+label", shadowSelector, ':before {box-shadow: none;border-color: #888888;background-color: #dddddd;}[type="checkbox"]:disabled:checked', shadowSelector, "+label", shadowSelector, ':after {color: #999999;}[type="checkbox"]:disabled', shadowSelector, "+label", shadowSelector, " {color: #aaaaaa;}.noBottomMargin", shadowSelector, " {margin-bottom: 0 !important;}.errorColor", shadowSelector, " {color: #D24532;}.edd-required", shadowSelector, " {line-height: var(--edd-default-line-height);}.form-control-label", shadowSelector, " {font-family: var(--input-label-font-family, var(--edd-default-font-family));font-style: normal;font-weight: var(--input-label-font-weight, 700);font-size: var(--input-label-font-size, var(--edd-default-font-size));line-height: var(--input-label-line-height, var(--edd-default-line-height));letter-spacing: var(--input-label-letter-spacing, var(--edd-default-letter-spacing));color: var(--input-label-color, var(--edd-default-font-color));}"].join("");
  }
  var inputEmail_default = [stylesheet9];

  // myedd-app/modules/c/inputEmail/inputEmail.html
  var $fragment17 = parseFragment`<span class="required-label${0}"${2}>*</span>`;
  var $fragment25 = parseFragment`<input type="email" class="form-control edd-input${0}"${"a0:name"}${"a0:id"}${"a0:aria-describedby"}${"a0:placeholder"}${"a0:maxlength"} autocomplete="off"${2}>`;
  var $fragment33 = parseFragment`<span class="ca-gov-icon-warning-circle edd-required pe-2${0}"${2}></span>`;
  var $fragment4 = parseFragment`<span class="errorColor${0}"${2}>${"t1"}</span>`;
  var $fragment5 = parseFragment`<strong class="errorColor lh-sm${0}"${2}>${"t1"}</strong>`;
  var $fragment6 = parseFragment`<strong class="errorColor lh-sm${0}"${2}>${"t1"}</strong>`;
  var stc010 = {
    classMap: {
      "form-group": true
    },
    key: 0
  };
  var stc17 = {
    "form-control-label": true
  };
  var stc23 = {
    "edd-alert-text": true,
    "text-danger": true,
    "d-none": true,
    "d-flex": true
  };
  var stc33 = {
    classMap: {
      "errorColor": true
    },
    key: 9
  };
  var stc43 = {
    classMap: {
      "errorColor": true
    },
    key: 12
  };
  var stc53 = {
    classMap: {
      "errorColor": true
    },
    key: 15
  };
  function tmpl11($api, $cmp, $slotset, $ctx) {
    const { gid: api_scoped_id, st: api_static_fragment, d: api_dynamic_text, t: api_text, h: api_element, b: api_bind, sp: api_static_part } = $api;
    const { _m0, _m1 } = $ctx;
    return [api_element("div", stc010, [api_element("label", {
      classMap: stc17,
      attrs: {
        "for": api_scoped_id($cmp.id)
      },
      key: 1
    }, [$cmp.required ? api_static_fragment($fragment17, 3) : null, api_text(api_dynamic_text($cmp.label))]), api_static_fragment($fragment25, 5, [api_static_part(0, {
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
    }, null)]), api_element("p", {
      classMap: stc23,
      attrs: {
        "id": api_scoped_id("emailError")
      },
      key: 6
    }, [api_static_fragment($fragment33, 8), api_element("span", stc33, [$cmp.showLA ? api_static_fragment($fragment4, 11, [api_static_part(1, null, api_dynamic_text($cmp.spanishLead))]) : null, !$cmp.showTA ? api_element("span", stc43, [$cmp.showBoldError ? api_static_fragment($fragment5, 14, [api_static_part(1, null, api_dynamic_text($cmp.emailErrorTxt))]) : null, api_text(api_dynamic_text($cmp.alertText))]) : null, $cmp.showTA ? api_element("span", stc53, [api_text(api_dynamic_text($cmp.alertTextLead)), $cmp.showBoldError ? api_static_fragment($fragment6, 17, [api_static_part(1, null, api_dynamic_text($cmp.boldTail))]) : null]) : null])])])];
  }
  var inputEmail_default2 = registerTemplate(tmpl11);
  tmpl11.stylesheets = [];
  tmpl11.stylesheetToken = "lwc-1c7o0dodh0t";
  if (inputEmail_default) {
    tmpl11.stylesheets.push.apply(tmpl11.stylesheets, inputEmail_default);
  }
  if (empty_scoped_default) {
    tmpl11.stylesheets.push.apply(tmpl11.stylesheets, empty_scoped_default);
  }
  freezeTemplate(tmpl11);

  // myedd-app/modules/c/inputEmail/inputEmail.js
  var LEADING_SPACE_LANGUAGES = ["en_US", "es", "vi", "hy"];
  var EMAIL_FORMAT = /^[0-9a-zA-Z!#$%&*+/=?^_{|}-]+(?:\.[0-9a-zA-Z!#$%&*+/=?^_{|}-]+)*@[0-9a-zA-Z]+(?:-[0-9a-zA-Z]+)*(?:\.[0-9a-zA-Z]+)+$/;
  var blank = (v) => v == null || v === "" || v === "undefined";
  var urlParam2 = (name) => new URL(window.location.href).searchParams.get(name);
  var InputEmail = class extends LightningElement {
    constructor(...args) {
      super(...args);
      this.value = void 0;
      this.required = void 0;
      this.confirmvalue = void 0;
      this.id = void 0;
      this.placeholder = void 0;
      this.name = void 0;
      this.label = void 0;
      this.alertText = void 0;
      this.emailFieldvalue = void 0;
      this.emailError = false;
      this.emailValidate = false;
      this.languageSelected = void 0;
      this.exclude = false;
      this.maxLength = void 0;
      this.emailHasError = false;
      this.showBoldError = false;
      this.emailErrorTxt = void 0;
      this.spanishText = "La";
      this.showLA = false;
      this.currentLanguage = void 0;
      this.showTA = false;
      this.blockedDomains = [];
      this.labels = labels_default;
    }
    get spanishLead() {
      return this.spanishText + " ";
    }
    get alertTextLead() {
      return (this.alertText || "") + " ";
    }
    get boldTail() {
      return (this.emailErrorTxt || "") + this.labels.Dot_Change;
    }
    connectedCallback() {
      if (!this.exclude) this.handleInit();
    }
    handleChange(e) {
      this.template.querySelector(".edd-alert-text").classList.add("d-none");
      this.value = e.target.value;
      this.emailErrorTxt = this.labels.Email;
      this.dispatchEvent(new CustomEvent("change", {
        detail: {
          name: this.name,
          value: e.target.value
        }
      }));
      this.showLA = false;
    }
    /** The list of email domains the site will not accept. */
    handleInit() {
      getEmailDomain().then((rows) => {
        this.blockedDomains = rows || [];
      }).catch(() => {
      });
    }
    showError(text) {
      this.emailHasError = true;
      const language = urlParam2("language");
      if (language != null && language.length > 0 && language !== "undefined") this.currentLanguage = language;
      this.template.querySelector(".edd-input").classList.add("edd-input-error");
      this.template.querySelector(".edd-alert-text").classList.remove("d-none");
      this.alertText = LEADING_SPACE_LANGUAGES.includes(this.currentLanguage) ? " " + text : text;
    }
    hideError() {
      this.alertText = null;
      this.emailHasError = false;
      this.template.querySelector(".edd-input").classList.remove("edd-input-error");
      this.template.querySelector(".edd-alert-text").classList.add("d-none");
    }
    get hasError() {
      return this.emailHasError;
    }
    validateConfirmEmail() {
      if (blank(this.value)) this.showError(this.labels.Confirm_Email_Validation);
      else this.hideError();
    }
    validateEmail() {
      this.showBoldError = false;
      if (blank(this.value)) {
        this.showError(this.labels.Invalid_Email_Error_Note);
        return false;
      }
      this.hideError();
      return this.spaceCheck();
    }
    spaceCheck() {
      this.showBoldError = false;
      if (/\s/.test(this.value)) {
        this.showError(this.labels.Email_Space_Validation);
        return false;
      }
      this.hideError();
      return this.diacriticalMarksAccentsFormat();
    }
    diacriticalMarksAccentsFormat() {
      this.showBoldError = false;
      const local = this.value.substring(0, this.value.indexOf("@"));
      if (!/(['~`]|[À-ž])/.test(local)) {
        this.hideError();
        return this.emailFormat();
      }
      this.showError(this.labels.Email_Address_Validation);
      return void 0;
    }
    emailFormat() {
      this.showBoldError = false;
      if (EMAIL_FORMAT.test(this.value)) return this.emailLength();
      this.showError(this.labels.Invalid_Email_Error_Note);
      return false;
    }
    emailLength() {
      const language = urlParam2("language");
      if (this.value.length > 80) {
        this.showLA = language === "es";
        this.showTA = language === "tl";
        this.showBoldError = true;
        if (language === "hy") this.emailErrorTxt = this.emailErrorTxt.toLowerCase() + "\u0568";
        if (this.showLA || this.showTA) this.emailErrorTxt = this.emailErrorTxt.toLowerCase();
        this.showError(this.labels.Email_Length_Validation);
        return false;
      }
      this.showLA = false;
      this.showBoldError = false;
      return this.domainValidate();
    }
    domainValidate() {
      this.showBoldError = false;
      const domain = this.value.substring(this.value.lastIndexOf("@") + 1).toLowerCase();
      const blocked = this.blockedDomains.some((row) => String(row.Email_Domains__c).toLowerCase() === domain);
      if (!blocked) return true;
      this.showError(this.name === "email-change" ? this.labels.Validate_Email_Address : this.labels.Invalid_Email_Error_Note);
      return false;
    }
    validateLoginEmail() {
      this.showBoldError = false;
      if (blank(this.value)) {
        this.showError(this.labels.Email_Required);
        return false;
      }
      this.hideError();
      return true;
    }
    focusInput() {
      this.template.querySelector("input").focus();
    }
    /*LWC compiler v9.7.1*/
  };
  registerDecorators(InputEmail, {
    publicProps: {
      value: {
        config: 0
      },
      required: {
        config: 0
      },
      confirmvalue: {
        config: 0
      },
      id: {
        config: 0
      },
      placeholder: {
        config: 0
      },
      name: {
        config: 0
      },
      label: {
        config: 0
      },
      alertText: {
        config: 0
      },
      emailFieldvalue: {
        config: 0
      },
      emailError: {
        config: 0
      },
      emailValidate: {
        config: 0
      },
      languageSelected: {
        config: 0
      },
      exclude: {
        config: 0
      },
      maxLength: {
        config: 0
      },
      emailHasError: {
        config: 0
      },
      hasError: {
        config: 1
      }
    },
    publicMethods: ["showError", "hideError", "validateConfirmEmail", "validateEmail", "domainValidate", "validateLoginEmail", "focusInput"],
    fields: ["showBoldError", "emailErrorTxt", "spanishText", "showLA", "currentLanguage", "showTA", "blockedDomains", "labels"]
  });
  var __lwc_component_class_internal11 = registerComponent(InputEmail, {
    tmpl: inputEmail_default2,
    sel: "c-input-email",
    apiVersion: 66
  });
  var inputEmail_default3 = __lwc_component_class_internal11;

  // myedd-app/modules/c/inputPassword/inputPassword.css
  function stylesheet10(token, useActualHostSelector, useNativeDirPseudoclass) {
    var shadowSelector = token ? "[" + token + "]" : "";
    var hostSelector = token ? "[" + token + "-host]" : "";
    var suffixToken = token ? "-" + token : "";
    return [useActualHostSelector ? ":host {" : hostSelector + " {", "--edd-primary-color: #046B99;--edd-default-font-color: #333333;--edd-primary-font-color: #FFFFFF;--edd-default-font-size: 20px;--edd-default-font-family: 'Public Sans', sans-serif;--edd-danger-color: #D24532;--edd-input-focus-color: #9746FF;--edd-secondary-button-color: #555555;--edd-understated-color: #E1F2F7;--edd-success-color: #16872E;--edd-warning-color: #FDB81E;--edd-btn-default-border-color: #555555;--edd-hover-color: #B55E00;--edd-secondary-font-family: 'Bree Serif', sans-serif;--edd-default-letter-spacing: 0.3px;--edd-default-line-height: 30px;--edd-default-line-height-mobile: 30px;}*", shadowSelector, " {font-family: var(--edd-default-font-family);font-size: var(--edd-default-font-size);color: var(--edd-default-font-color);line-height: var(--edd-default-line-height);letter-spacing: var(--edd-default-letter-spacing);}.container-fluid", shadowSelector, " {background-color: #ffffff;}.edd-form-information", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .edd-mr-bottom-header", shadowSelector, " {margin-bottom: 30px;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 45px;}.edd-mr-top-bottom", shadowSelector, " {margin-top: 30px !important;margin-bottom: 30px !important;}h1", shadowSelector, ",h2", shadowSelector, ",h3", shadowSelector, ",h4", shadowSelector, ",h5", shadowSelector, ",h6", shadowSelector, ",button", shadowSelector, ",button", shadowSelector, " label", shadowSelector, " {font-family: var(--edd-secondary-font-family);}button", shadowSelector, " label", shadowSelector, " {color: var(--edd-primary-font-color);font-weight: normal;}a", shadowSelector, " {color: var(--edd-primary-color);background-image: -webkit-linear-gradient(right, var(--edd-primary-color) 50%, transparent 50%);background-image: -moz-linear-gradient(right, var(--edd-primary-color) 50%, transparent 50%);background-image: linear-gradient(to right, var(--edd-primary-color) 50%, transparent 50%);background-repeat: repeat-x;background-size: 2px 1px;background-position: center bottom 4%;background-origin: padding-box;text-decoration: none !important;}.form-select", shadowSelector, " {background-image: url('/sfsites/c/resource/ca_icons/caret-down-solid.svg') !important;}.white-background", shadowSelector, " {background-color: #fff;}.white-text", shadowSelector, " {color: #fff;}.edd-required", shadowSelector, " {color: var(--edd-danger-color);font-weight: bold;font-size: 20px;line-height: unset;}.form-group", shadowSelector, " {margin-bottom: unset;}.left-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0 0 28px;}.center-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0 0 20px;}.edd-form", shadowSelector, " .edd-link-bottom", shadowSelector, " {padding: 0 0 35px;}.edd-body", shadowSelector, " {min-height: 600px;}.required-label", shadowSelector, " {color: var(--edd-danger-color) !important;font-weight: bold;}.slds-form-element__help", shadowSelector, ",.slds-form-element__helper", shadowSelector, " {--bs-text-opacity: 1;color: rgba(var(--bs-danger-rgb), var(--bs-text-opacity)) !important;font-family: var(--edd-default-font-family) !important;font-size: var(--edd-default-font-size) !important;}input:not([type='checkbox'], [type='radio'])", shadowSelector, ",select", shadowSelector, " {height: 60px;border-radius: 15px;border-color: #888888;border: 1px solid #888888;margin-bottom: 8px;margin-top: 8px;}.form-control:focus", shadowSelector, ",.form-select:focus", shadowSelector, " {box-shadow: unset !important;}input:focus", shadowSelector, ",.edd-input:focus", shadowSelector, " {border: 2px solid #9746FF;outline: unset !important;}.edd-btn:focus", shadowSelector, " {}.edd-password-toggle", shadowSelector, " {float: right;font-size: 20px;cursor: pointer;display: flex;align-items: center;justify-content: unset;position: relative;width: 79px;color: #006892;line-height: 18px;}.ca-gov-icon-eye", shadowSelector, ':before {content: "\\e91f";color: #006892;font-size: 30px;line-height: 45px;}.ca-gov-icon-eye-slash', shadowSelector, " {color: #006892;font-size: 30px;}.card-default", shadowSelector, " {background-color: var(--edd-default-color);}.card-understated", shadowSelector, " {background-color: var(--edd-understated-color);}.card-error", shadowSelector, " {background-color: var(--edd-danger-color);color: white !important;}.card-success", shadowSelector, " {background-color: var(--edd-success-color);color: white !important;}.card-primary", shadowSelector, " {background-color: var(--edd-primary-color);color: white !important;}.card-warning", shadowSelector, " {background-color: var(--edd-warning-color);color: #333333 !important;}.card-understated2", shadowSelector, " {background-color: var(--edd-understated-color);}.card-style", shadowSelector, " {min-height: 2.625rem;font-size: 16px;padding-top: 0.5em;}.card-body", shadowSelector, " {font-size: 16px;}.card-default-border", shadowSelector, " {border-color: var(--edd-default-color);}.card-understated-border", shadowSelector, " {border-color: var(--edd-understated-color);}.card-error-border", shadowSelector, " {border-color: var(--edd-danger-color);}.card-success-border", shadowSelector, " {border-color: var(--edd-success-color);}.card-primary-border", shadowSelector, " {border-color: #17A2B8;}.card-warning-border", shadowSelector, " {border-color: var(--edd-warning-color);}.card-understated2-border", shadowSelector, " {border-color: var(--edd-understated-color);}.padding-after-icon", shadowSelector, " {padding-right: 0.5rem;}.edd-btn", shadowSelector, " {border-radius: 15px;min-height: 60px;padding: 15px 22px;}.edd-btn", shadowSelector, ",.edd-btn-large", shadowSelector, " {width: 100%;font-size: 21px;}.btn:focus", shadowSelector, " {border: none;}.edd-btn-primary", shadowSelector, " {color: var(--edd-primary-font-color);background-color: var(--edd-primary-color);border: 1px solid var(--edd-primary-color);}.edd-btn-primary:hover", shadowSelector, " {color: #fff;background-color: #035376;border: 1px solid #035376;}.edd-btn-secondary", shadowSelector, " {color: var(--edd-secondary-button-color);background-color: whitesmoke;border: 1px solid var(--edd-secondary-button-color);}.edd-btn-secondary:hover", shadowSelector, " {color: #02374e;background-color: #fff;border: 1px solid#000;}button", shadowSelector, " .edd-icon", shadowSelector, " {color: #ffff;font-size: 30px !important;padding-right: 13px;}.valid", shadowSelector, ",.valid", shadowSelector, " i", shadowSelector, ",.valid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-success-color);}.invalid", shadowSelector, ",.invalid", shadowSelector, " i", shadowSelector, ",.invalid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-danger-color);}@media only screen and (min-width : 300px) {.left-div-form", shadowSelector, " {margin: 31px 0 50px;}.bottom-footer", shadowSelector, " {text-align: center;}}@media only screen and (max-width : 400px) {.edd-btn", shadowSelector, " label", shadowSelector, " {word-break: break-word;}}@media only screen and (min-width : 768px) {.left-div-form", shadowSelector, " {margin: 42px 0 50px;}.edd-btn", shadowSelector, " {min-width: 8.125rem;width: auto;}.edd-btn-large", shadowSelector, " {min-height: 44px;height: auto;min-width: 220px;width: auto;}.bottom-footer", shadowSelector, " {text-align: start;}.help-links", shadowSelector, " li", shadowSelector, " {padding-right: 30px;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-right: 1rem !important;margin-bottom: 0.5rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-left: 1rem !important;margin-bottom: 0.5rem !important;}}@media only screen and (min-width : 1200px) {.button-style", shadowSelector, " {width: 30%;}.left-div-form", shadowSelector, " {margin: 40px 0 50px;}.w-max-content", shadowSelector, " {width: max-content;}}@media only screen and (min-width : 1440px) {.button-style", shadowSelector, " {width: 30%;}.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 9.5em 0em !important;}.left-div-form", shadowSelector, " {margin: 40px 0 50px;}ul.navbar-nav", shadowSelector, " li", shadowSelector, " {padding: 0em 2em 0em 2em;}.nav-icon", shadowSelector, " {font-size: 32px;}}@media screen and (max-width : 1680px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 8.4em 0em !important;}}@media screen and (max-width : 1440px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 5.5em 0em !important;}}@media screen and (max-width : 1366px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 4.5em 0em !important;}}@media screen and (max-width : 1280px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 1em 0em !important;}}@media screen and (max-width : 768px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0px 28px 0px 28px !important;}.help-links", shadowSelector, " {text-align: center;}.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, "::after {content: '|';padding: 5px;color: #fff;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 35px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 25px;}}@media screen and (min-width : 769px) {.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 45px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .language-link-div.edd-mr-bottom", shadowSelector, " {margin-bottom: 26px;}}@media only screen and (width:768px) {.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, "::after {content: '';}}input", shadowSelector, "::-ms-reveal {display: none;}.message-header", shadowSelector, " {font-size: 28.8px;}.message-body", shadowSelector, " {line-height: 40px;letter-spacing: 0.3px;}.edd-input-error", shadowSelector, " {box-sizing: border-box;border: 2px solid var(--edd-danger-color) !important;}@media only screen and (width:768px) {", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 18px !important;}}", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 20px !important;--lwc-heightInput: 60px !important;--slds-c-input-radius-border: 15px !important;--slds-c-input-color-border: #888888 !important;--lwc-colorBorderError: var(--edd-danger-color) !important;}", useActualHostSelector ? ":host .selectQuestion-combo" : hostSelector + " .selectQuestion-combo", shadowSelector, " {--slds-c-input-shadow: unset !important;}.icon-bgcolor", shadowSelector, " {background-color: #daa520;}.iconspace", shadowSelector, " {padding-right: 5px;}.pt-30", shadowSelector, " {padding-top: 30px;}.ft-inherit", shadowSelector, " {font-size: inherit;line-height: inherit;letter-spacing: inherit;}h1", shadowSelector, " {font-size: 36px;line-height: 44px;letter-spacing: 0.3px;}.help-text", shadowSelector, ",.intro-text", shadowSelector, ",.help-text", shadowSelector, ">*", shadowSelector, ",.intro-text", shadowSelector, ">*", shadowSelector, " {font-size: 24px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ",.body-text", shadowSelector, ",.body-text", shadowSelector, ">*", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}button", shadowSelector, ",button", shadowSelector, " label", shadowSelector, " {font-size: 21px;line-height: 26px;letter-spacing: 0.7px;}.req-text", shadowSelector, ",.req-text", shadowSelector, " *", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}@media only screen and (max-width : 769px) {h1", shadowSelector, " {font-size: 32px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ", .help-text", shadowSelector, ", .intro-text", shadowSelector, ", .body-text", shadowSelector, ", .help-text", shadowSelector, ">*", shadowSelector, ", .intro-text", shadowSelector, ">*", shadowSelector, ", .body-text", shadowSelector, ">*", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.1px;}.edd-grp-btn-bottom", shadowSelector, " {margin-bottom: 1rem;}}.form-control-label", shadowSelector, " {line-height: 30px;}.text-danger", shadowSelector, " {color: #D24532 !important;line-height: 24px;}.skip-link", shadowSelector, " {position: absolute;top: -2px;z-index: 9999;font-size: 15px;margin-left: 10px;background: #fffbfb;border-bottom-right-radius: 5px;padding: 0 8px;left: 50% !important;transform: translate(-50%, -100%);clip: unset;border-bottom-left-radius: 5px;}.skip-link:focus", shadowSelector, " {transform: translate(-50%, 0%);}.skip-link:hover", shadowSelector, " {color: var(--edd-default-font-color);text-decoration: underline !important;}h1:focus-visible", shadowSelector, " {outline: unset;}.main-content", shadowSelector, ' {min-height: unset;}[type="checkbox"]:not(:checked)', shadowSelector, ',[type="checkbox"]:checked', shadowSelector, ' {position: absolute;left: -9999px;}[type="checkbox"]:not(:checked)', shadowSelector, "+label", shadowSelector, ',[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, ' {display: inline-block;margin-left: 0.5rem;}[type="checkbox"]:not(:checked)', shadowSelector, "+label", shadowSelector, ':before,[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, `:before {content: '';position: absolute;left: 0px;top: 7px;width: 25px;height: 25px;border: 2px solid #888888;background: #ffffff;border-radius: 2px;box-shadow: inset 0 1px 3px rgba(0, 0, 0, .1);}[type="checkbox"]:not(:checked)`, shadowSelector, "+label", shadowSelector, ':after,[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, `:after {content: '';position: absolute;top: 9px;left: 8px;font-size: 20px;line-height: 1.2;color: #0070D2;transition: all .2s;font-weight: bold;transform: rotate(45deg) !important;height: 15px;width: 9px;border-bottom: 4px solid #0070D2;border-right: 4px solid #0070D2;}[type="checkbox"]:not(:checked)`, shadowSelector, "+label", shadowSelector, ':after {opacity: 0;transform: scale(0);}[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, ':after {opacity: 1;transform: scale(1);}[type="checkbox"]:disabled:not(:checked)', shadowSelector, "+label", shadowSelector, ':before,[type="checkbox"]:disabled:checked', shadowSelector, "+label", shadowSelector, ':before {box-shadow: none;border-color: #888888;background-color: #dddddd;}[type="checkbox"]:disabled:checked', shadowSelector, "+label", shadowSelector, ':after {color: #999999;}[type="checkbox"]:disabled', shadowSelector, "+label", shadowSelector, " {color: #aaaaaa;}.noBottomMargin", shadowSelector, " {margin-bottom: 0 !important;}strong", shadowSelector, " {color: #D24532;}.input-group-text", shadowSelector, " {height: 60px;font-weight: 500;border-radius: 15px;border-color: #888888;border: 1px solid #888888;background-color: white;border-left: unset;min-width: 117px;margin-bottom: 8px;margin-top: 8px;}input", shadowSelector, " {border-right: unset !important;padding-right: 0;}.border-color", shadowSelector, " {border: 2px solid var(--edd-input-focus-color);border-left: unset;}.password-icon", shadowSelector, " {border: 2px solid var(--edd-input-focus-color);}.edd-password-toggle:focus", shadowSelector, ",.edd-password-toggle:focus-visible", shadowSelector, ",.input-group-text:focus", shadowSelector, ",.input-group-text:focus-visible", shadowSelector, " {outline: none !important;box-shadow: none !important;}.edd-password-toggle:focus-visible", shadowSelector, ",.edd-password-toggle.password-icon", shadowSelector, " {border: 2px solid var(--edd-input-focus-color) !important;}.width-auto", shadowSelector, " {width: auto;}.custom-width-input-password-vi", shadowSelector, " {width: 8.806rem;}.custom-width-input-password-hy", shadowSelector, " {width: 10.375rem;}.custom-width-input-password-tl", shadowSelector, " {width: 8.125rem;}.toAddCss", shadowSelector, " i", shadowSelector, " {display: inline-block;}.ulcs", shadowSelector, " {display: flex;align-items: baseline;}.ca-gov-icon-close-mark", shadowSelector, ",.ca-gov-icon-check-mark", shadowSelector, " {position: relative;font-size: 18px;padding-right: 8.5px;}.edd-input-error", shadowSelector, " {box-sizing: border-box;border: 2px solid var(--edd-danger-color) !important;border-right-style: none !important;}.edd-input-toggle-error", shadowSelector, " {box-sizing: border-box;border: 2px solid var(--edd-danger-color) !important;border-left-style: none !important;}.pwd-req-set", shadowSelector, " i", shadowSelector, " {font-weight: bold;font-size: 25px;}.pwd-req-set", shadowSelector, " p", shadowSelector, " {font-size: 20px;line-height: 18px;letter-spacing: 0.3px;margin-top: 8px;}.pwd-req-set", shadowSelector, " p", shadowSelector, " {}.pwd-req-set", shadowSelector, " p", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}.pwd-req-set", shadowSelector, " p:not(:first-child)", shadowSelector, " {margin-top: 16px;}.pwd-req-set", shadowSelector, " p:last-child", shadowSelector, " {margin-bottom: 16px;}.eye-m-icon", shadowSelector, " {margin-top: 4px;}.eye-width-spn", shadowSelector, " {width: 38px;}.set-icon", shadowSelector, " {padding-top: 0.2rem;}.form-control-label", shadowSelector, " {font-family: var(--input-label-font-family, var(--edd-default-font-family));font-style: normal;font-weight: var(--input-label-font-weight, 700);font-size: var(--input-label-font-size, var(--edd-default-font-size));line-height: var(--input-label-line-height, var(--edd-default-line-height));letter-spacing: var(--input-label-letter-spacing, var(--edd-default-letter-spacing));color: var(--input-label-color, var(--edd-default-font-color););}.edd-password-toggle", shadowSelector, " {font-family: var(--password-toggle-font-family, var(--edd-default-font-family));font-style: normal;font-weight: var(--password-toggle-font-weight, 500);font-size: var(--password-toggle-font-size, 20px);line-height: var(--password-toggle-line-height, 18px);letter-spacing: var(--password-toggle-letter-spacing, 0.3px);color: var(--password-toggle-color, #006892);}.ca-gov-icon-eye", shadowSelector, ",.ca-gov-icon-eye-slash", shadowSelector, ",.ca-gov-icon-eye", shadowSelector, "::before,.ca-gov-icon-eye-slash", shadowSelector, "::before {color: var(--password-icon-color, #006892);font-size: var(--password-icon-size, 30px);line-height: var(--password-icon-line-height, 45px);}"].join("");
  }
  var inputPassword_default = [stylesheet10];

  // myedd-app/modules/c/inputPassword/inputPassword.html
  var $fragment18 = parseFragment`<span class="required-label${0}"${2}>*</span>`;
  var $fragment26 = parseFragment`<div class="input-group${0}"${2}><input type="password" class="form-control password-field${0}"${"a1:name"}${"a1:id"}${"a1:aria-describedby"}${"a1:placeholder"}${"a1:maxlength"}${2}><span class="input-group-text edd-password-toggle set-visibility${0}" tabindex="0" role="button"${2}><i class="ca-gov-icon-eye set-icon${0}"${2}></i>${"t4"}</span></div>`;
  var $fragment34 = parseFragment`<i${"c0"} role="img"${"a0:aria-label"} tabindex="-1"${2}></i>`;
  var $fragment42 = parseFragment`<p data-id="letter" class="toAddCss d-flex${0}"${2}><i${"c1"} role="img"${"a1:aria-label"} tabindex="-1"${2}></i>${"t2"}</p>`;
  var $fragment52 = parseFragment`<p data-id="number" class="toAddCss d-flex${0}"${2}><i${"c1"} role="img"${"a1:aria-label"} tabindex="-1"${2}></i>${"t2"}</p>`;
  var $fragment62 = parseFragment`<p data-id="sym" class="toAddCss d-flex${0}"${2}><i${"c1"} role="img"${"a1:aria-label"} tabindex="-1"${2}></i>${"t2"}</p>`;
  var $fragment7 = parseFragment`<span class="ca-gov-icon-warning-circle edd-required pe-2${0}"${2}></span>`;
  var $fragment8 = parseFragment`<strong${3}>${"t1"}</strong>`;
  var stc011 = {
    classMap: {
      "form-group": true
    },
    key: 0
  };
  var stc18 = {
    "form-control-label": true
  };
  var stc24 = {
    classMap: {
      "pwd-req-set": true
    },
    key: 6
  };
  var stc34 = {
    classMap: {
      "toAddCss": true,
      "d-flex": true
    },
    attrs: {
      "data-id": "length"
    },
    key: 7
  };
  var stc44 = {
    "edd-alert-text": true,
    "text-danger": true,
    "pb-2": true,
    "d-none": true,
    "d-flex": true
  };
  function tmpl12($api, $cmp, $slotset, $ctx) {
    const { gid: api_scoped_id, st: api_static_fragment, d: api_dynamic_text, t: api_text, h: api_element, b: api_bind, sp: api_static_part, ncls: api_normalize_class_name, c: api_custom_element } = $api;
    const { _m0, _m1 } = $ctx;
    return [api_element("div", stc011, [api_element("label", {
      classMap: stc18,
      attrs: {
        "for": api_scoped_id($cmp.id)
      },
      key: 1
    }, [$cmp.required ? api_static_fragment($fragment18, 3) : null, api_text(api_dynamic_text($cmp.label))]), api_static_fragment($fragment26, 5, [api_static_part(1, {
      on: _m0 || ($ctx._m0 = {
        "input": api_bind($cmp.handleChange),
        "focus": api_bind($cmp.focusPassword),
        "focusout": api_bind($cmp.handleFoucsOut)
      }),
      attrs: {
        "name": $cmp.name,
        "id": api_scoped_id($cmp.id),
        "aria-describedby": api_scoped_id("passwordError"),
        "placeholder": $cmp.placeholder,
        "maxlength": $cmp.maxlength
      }
    }, null), api_static_part(2, {
      on: _m1 || ($ctx._m1 = {
        "click": api_bind($cmp.iconClicked),
        "keydown": api_bind($cmp.handleKeyDownIcon),
        "focus": api_bind($cmp.focusPasswordIcon),
        "focusout": api_bind($cmp.handleFoucsOutIcon)
      })
    }, null), api_static_part(4, null, " " + api_dynamic_text($cmp.visibility))]), $cmp.validateSet ? api_element("div", stc24, [$cmp.showMinLen ? api_element("p", stc34, [api_static_fragment($fragment34, 9, [api_static_part(0, {
      className: api_normalize_class_name($cmp.lengthIconClass),
      attrs: {
        "aria-label": $cmp.lengthIconAria
      }
    }, null)]), api_custom_element("lightning-formatted-rich-text", formattedRichText_default3, {
      props: {
        "value": $cmp.minLengthCriteriaText
      },
      key: 10
    })]) : null, $cmp.showMinUpperLowercase ? api_static_fragment($fragment42, 12, [api_static_part(1, {
      className: api_normalize_class_name($cmp.letterIconClass),
      attrs: {
        "aria-label": $cmp.letterIconAria
      }
    }, null), api_static_part(2, null, api_dynamic_text($cmp.labels.Use_UpperLowercases))]) : null, $cmp.showMinNumError ? api_static_fragment($fragment52, 14, [api_static_part(1, {
      className: api_normalize_class_name($cmp.numberIconClass),
      attrs: {
        "aria-label": $cmp.numberIconAria
      }
    }, null), api_static_part(2, null, api_dynamic_text($cmp.labels.Use_Number))]) : null, $cmp.showMinSym ? api_static_fragment($fragment62, 16, [api_static_part(1, {
      className: api_normalize_class_name($cmp.symbolIconClass),
      attrs: {
        "aria-label": $cmp.symbolIconAria
      }
    }, null), api_static_part(2, null, api_dynamic_text($cmp.labels.Use_Symbol))]) : null]) : null, api_element("p", {
      classMap: stc44,
      attrs: {
        "id": api_scoped_id("passwordError")
      },
      key: 17
    }, [api_static_fragment($fragment7, 19), $cmp.makePasswordBold ? api_static_fragment($fragment8, 21, [api_static_part(1, null, api_dynamic_text($cmp.labels.Password))]) : null, api_text(api_dynamic_text($cmp.alertText))])])];
  }
  var inputPassword_default2 = registerTemplate(tmpl12);
  tmpl12.stylesheets = [];
  tmpl12.stylesheetToken = "lwc-4qhiafgmhjp";
  if (inputPassword_default) {
    tmpl12.stylesheets.push.apply(tmpl12.stylesheets, inputPassword_default);
  }
  if (empty_scoped_default) {
    tmpl12.stylesheets.push.apply(tmpl12.stylesheets, empty_scoped_default);
  }
  freezeTemplate(tmpl12);

  // myedd-app/modules/c/inputPassword/inputPassword.js
  var HIDDEN_MARK = "ca-gov-icon-close-mark invisible";
  var CHECK = "ca-gov-icon-check-mark";
  var CLOSE = "ca-gov-icon-close-mark";
  var TOGGLE_WIDTH = {
    es: "custom-width-input-password-vi",
    vi: "custom-width-input-password-vi",
    hy: "custom-width-input-password-hy",
    tl: "custom-width-input-password-tl"
  };
  var blank2 = (v) => v == null || v === "";
  var InputPassword = class extends LightningElement {
    constructor(...args) {
      super(...args);
      this.value = void 0;
      this.id = void 0;
      this.placeholder = void 0;
      this.name = void 0;
      this.label = void 0;
      this.required = void 0;
      this.alertText = void 0;
      this.passwordValue = void 0;
      this.validateSet = void 0;
      this.userEmail = void 0;
      this.focus = void 0;
      this.exclude = void 0;
      this.minLength = void 0;
      this.minLowercase = void 0;
      this.minUppercase = void 0;
      this.minSymbol = void 0;
      this.minNumber = void 0;
      this.showMinUpperLowercase = true;
      this.showMinNumError = true;
      this.showMinLen = true;
      this.showMinSym = true;
      this.checkValid = {};
      this.passwordPolicySuccess = false;
      this.checkOnlyForUpper = false;
      this.checkOnlyForLower = false;
      this.makePasswordBold = false;
      this.supportedPassword = void 0;
      this.runOnce = true;
      this.maxlength = 72;
      this.language = void 0;
      this.letterIconClass = HIDDEN_MARK;
      this.symbolIconClass = HIDDEN_MARK;
      this.lengthIconClass = HIDDEN_MARK;
      this.numberIconClass = HIDDEN_MARK;
      this.passwordHasError = false;
      this.labels = labels_default;
      this.visibility = labels_default.Registration_Pwd_Show;
    }
    connectedCallback() {
      this.language = new URL(window.location.href).searchParams.get("language") || "";
      if (!this.exclude) this.handleInit();
    }
    get minLengthCriteriaText() {
      if (this.language === "ko") return String(this.minLength) + this.labels.Korean_Password_Validation;
      return this.labels.Use + String(this.minLength) + this.labels.Or_more_characters;
    }
    /** The password rules come from the server, so the checklist shows only the rules in force. */
    handleInit() {
      getPasswordPolicy().then((rows) => {
        const policy = rows[0];
        this.minLength = policy.minLength__c;
        this.minLowercase = policy.minLowerCase__c;
        this.minNumber = policy.minNumber__c;
        this.minSymbol = policy.minSymbol__c;
        this.minUppercase = policy.minUpperCase__c;
        if (this.minNumber == 0) this.showMinNumError = false;
        else this.checkValid.checkNumCount = false;
        if (this.minLength == 0) this.showMinLen = false;
        else this.checkValid.checkPasswordLength = false;
        if (this.minUppercase == 0 && this.minLowercase == 0) this.showMinUpperLowercase = false;
        else {
          if (this.minUppercase != 0) {
            this.checkValid.checkUpper = false;
            this.checkOnlyForUpper = true;
          }
          if (this.minLowercase != 0) {
            this.checkValid.checkLower = false;
            this.checkOnlyForLower = true;
          }
        }
        if (this.minSymbol == 0) this.showMinSym = false;
        else this.checkValid.checkSymbol = false;
      }).catch(() => {
      });
    }
    renderedCallback() {
      if (!this.runOnce) return;
      this.runOnce = false;
      if (this.focus) this.focusInput();
      const width = TOGGLE_WIDTH[this.language];
      if (width) this.template.querySelector(".edd-password-toggle").classList.add(width);
    }
    get toggle() {
      return this.template.querySelector(".edd-password-toggle");
    }
    focusPassword() {
      this.toggle.classList.add("border-color");
      this.makeValidationMessageFalse();
    }
    handleFoucsOut() {
      this.toggle.classList.remove("border-color");
    }
    focusPasswordIcon() {
      this.toggle.classList.add("password-icon");
    }
    handleFoucsOutIcon() {
      this.toggle.classList.remove("password-icon");
    }
    showError(text) {
      this.passwordHasError = true;
      this.template.querySelector(".password-field").classList.add("edd-input-error");
      this.toggle.classList.add("edd-input-toggle-error");
      this.template.querySelector(".edd-alert-text").classList.remove("d-none");
      this.alertText = text;
    }
    hideError() {
      this.passwordHasError = false;
      this.template.querySelector(".password-field").classList.remove("edd-input-error");
      this.toggle.classList.remove("edd-input-toggle-error");
      this.template.querySelector(".edd-alert-text").classList.add("d-none");
    }
    get hasError() {
      return this.passwordHasError;
    }
    /** Show or hide what was typed; the field's type and the eye icon swap together. */
    flipVisibility() {
      const field = this.template.querySelector(".password-field");
      const icon = this.template.querySelector(".set-icon");
      const hidden = field.getAttribute("type") === "password";
      field.removeAttribute("type");
      field.setAttribute("type", hidden ? "text" : "password");
      this.visibility = hidden ? this.labels.Registration_Pwd_Hide : this.labels.Registration_Pwd_Show;
      icon.classList.remove(hidden ? "ca-gov-icon-eye" : "ca-gov-icon-eye-slash");
      icon.classList.add(hidden ? "ca-gov-icon-eye-slash" : "ca-gov-icon-eye");
    }
    iconClicked() {
      this.flipVisibility();
    }
    handleKeyDownIcon(e) {
      if (e.key === "Enter" || e.code === "Space") {
        this.flipVisibility();
        e.preventDefault();
      }
    }
    mark(row, ok) {
      const el = this.template.querySelector(`[data-id="${row}"]`);
      if (!el) return;
      el.classList.remove(ok ? "invalid" : "valid");
      el.classList.add(ok ? "valid" : "invalid");
    }
    handleChange(e) {
      this.template.querySelector(".edd-alert-text").classList.add("d-none");
      const typed = e.target.value;
      this.supportedPassword = typed.includes("\\") ? typed.replace(/[\\]/g, "\\\\") : typed;
      this.passwordValue = typed;
      if (this.name === "password" || this.name === "new-password") {
        this.dispatchEvent(new CustomEvent("change", {
          detail: {
            name: this.name,
            passwordField: true,
            userPassword: this.supportedPassword
          }
        }));
        const numbers = typed.replace(/[^0-9]/g, "").length;
        const symbols = typed.replace(/[ <>0-9a-z]/gi, "").length;
        const uppers = typed.replace(/[^A-Z]/g, "").length;
        const lowers = typed.replace(/[^a-z]/g, "").length;
        if (this.showMinUpperLowercase) {
          this.checkValid.checkLower = lowers >= this.minLowercase;
          this.checkValid.checkUpper = uppers >= this.minUppercase;
          this.mark("letter", this.checkValid.checkLower && this.checkValid.checkUpper);
        } else if (this.checkOnlyForUpper) {
          this.checkValid.checkUpper = uppers >= this.minUppercase;
          this.mark("letter", this.checkValid.checkUpper);
        } else if (this.checkOnlyForLower) {
          this.checkValid.checkLower = lowers >= this.minLowercase;
          this.mark("letter", this.checkValid.checkLower);
        }
        if (this.showMinNumError) {
          this.checkValid.checkNumCount = numbers >= this.minNumber;
          this.mark("number", this.checkValid.checkNumCount);
        }
        if (this.showMinLen) {
          this.checkValid.checkPasswordLength = typed.length >= this.minLength;
          this.mark("length", this.checkValid.checkPasswordLength);
        }
        if (this.showMinSym) {
          this.checkValid.checkSymbol = symbols >= this.minSymbol;
          this.mark("sym", this.checkValid.checkSymbol);
        }
        this.passwordPolicySuccess = Object.values(this.checkValid).reduce((all, one) => all && one);
      } else if (this.name === "Login password" || this.name === "Validate password") {
        this.dispatchEvent(new CustomEvent("change", {
          detail: {
            name: this.name,
            passwordField: true,
            userPassword: typed
          }
        }));
      } else {
        this.dispatchEvent(new CustomEvent("change", {
          detail: {
            name: this.name,
            passwordField: false,
            userPassword: this.supportedPassword
          }
        }));
      }
      this.letterIconClass = this.checkValid.checkLower && this.checkValid.checkUpper ? CHECK : CLOSE;
      this.symbolIconClass = this.checkValid.checkSymbol ? CHECK : CLOSE;
      this.lengthIconClass = this.checkValid.checkPasswordLength ? CHECK : CLOSE;
      this.numberIconClass = this.checkValid.checkNumCount ? CHECK : CLOSE;
    }
    /** Returns true, and shows the field's own message, when nothing was typed. */
    throwValidationIfFieldEmpty() {
      if (!blank2(this.passwordValue)) {
        this.makePasswordBold = false;
        this.hideError();
        return false;
      }
      if (this.name === "Login password") this.showError(this.labels.PasswordRequired);
      if (this.name === "Validate password") this.showError(this.labels.PasswordRequiredSecurity);
      if (this.name === "password") {
        this.makePasswordBold = false;
        this.makeValidationMessageFalse();
        this.showError(this.labels.does_not_meet_the_requirements);
      }
      if (this.name === "confirm-new-password") this.showError(this.labels.Password_does_not_match);
      if (this.name === "confirm-password") this.showError(this.labels.Register_Enter_a_valid_password);
      if (this.name === "current-password") this.showError(this.labels.Enter_Current_Passsword);
      if (this.name === "new-password") {
        this.makeValidationMessageFalse();
        this.showError(this.labels.New_Password_Validation);
      }
      return true;
    }
    /** Once the field has been visited, every rule shows as unmet until it is met. */
    makeValidationMessageFalse() {
      this.template.querySelectorAll(".toAddCss").forEach((row) => {
        row.classList.remove("toAddCss");
        row.classList.add("invalid");
      });
      const input = this.template.querySelector("input");
      if (input.value === null || input.value === void 0 || input.value === "") {
        this.letterIconClass = CLOSE;
        this.symbolIconClass = CLOSE;
        this.lengthIconClass = CLOSE;
        this.numberIconClass = CLOSE;
      }
    }
    passwordResult() {
      return this.passwordPolicySuccess;
    }
    focusInput() {
      const input = this.template.querySelector("input");
      if (input) input.focus();
    }
    checkPasswordSpecialCharacter() {
      if (blank2(this.passwordValue)) return false;
      if (this.passwordValue.includes("<") || this.passwordValue.includes(">") || /([à-ž]|[À-Ž]|¡|¿)/.test(this.passwordValue)) {
        this.showError(this.labels.Accents_special_characters);
        this.makePasswordBold = false;
        return false;
      }
      return true;
    }
    get lengthIconAria() {
      return this.lengthIconClass === CHECK ? "Pass" : "Fail";
    }
    get letterIconAria() {
      return this.letterIconClass === CHECK ? "Pass" : "Fail";
    }
    get numberIconAria() {
      return this.numberIconClass === CHECK ? "Pass" : "Fail";
    }
    get symbolIconAria() {
      return this.symbolIconClass === CHECK ? "Pass" : "Fail";
    }
    /*LWC compiler v9.7.1*/
  };
  registerDecorators(InputPassword, {
    publicProps: {
      value: {
        config: 0
      },
      id: {
        config: 0
      },
      placeholder: {
        config: 0
      },
      name: {
        config: 0
      },
      label: {
        config: 0
      },
      required: {
        config: 0
      },
      alertText: {
        config: 0
      },
      passwordValue: {
        config: 0
      },
      validateSet: {
        config: 0
      },
      userEmail: {
        config: 0
      },
      focus: {
        config: 0
      },
      exclude: {
        config: 0
      },
      hasError: {
        config: 1
      }
    },
    publicMethods: ["showError", "hideError", "throwValidationIfFieldEmpty", "passwordResult", "focusInput", "checkPasswordSpecialCharacter"],
    fields: ["minLength", "minLowercase", "minUppercase", "minSymbol", "minNumber", "showMinUpperLowercase", "showMinNumError", "showMinLen", "showMinSym", "checkValid", "passwordPolicySuccess", "checkOnlyForUpper", "checkOnlyForLower", "makePasswordBold", "supportedPassword", "runOnce", "maxlength", "language", "letterIconClass", "symbolIconClass", "lengthIconClass", "numberIconClass", "passwordHasError", "labels", "visibility"]
  });
  var __lwc_component_class_internal12 = registerComponent(InputPassword, {
    tmpl: inputPassword_default2,
    sel: "c-input-password",
    apiVersion: 66
  });
  var inputPassword_default3 = __lwc_component_class_internal12;

  // myedd-app/modules/c/globalFooter/globalFooter.css
  function stylesheet11(token, useActualHostSelector, useNativeDirPseudoclass) {
    var shadowSelector = token ? "[" + token + "]" : "";
    var hostSelector = token ? "[" + token + "-host]" : "";
    var suffixToken = token ? "-" + token : "";
    return [useActualHostSelector ? ":host {" : hostSelector + " {", "--edd-primary-color: #046B99;--edd-default-font-color: #333333;--edd-primary-font-color: #FFFFFF;--edd-default-font-size: 20px;--edd-default-font-family: 'Public Sans', sans-serif;--edd-danger-color: #D24532;--edd-input-focus-color: #9746FF;--edd-secondary-button-color: #555555;--edd-understated-color: #E1F2F7;--edd-success-color: #16872E;--edd-warning-color: #FDB81E;--edd-btn-default-border-color: #555555;--edd-hover-color: #B55E00;--edd-secondary-font-family: 'Bree Serif', sans-serif;--edd-default-letter-spacing: 0.3px;--edd-default-line-height: 30px;--edd-default-line-height-mobile: 30px;}*", shadowSelector, " {font-family: var(--edd-default-font-family);font-size: var(--edd-default-font-size);color: var(--edd-default-font-color);line-height: var(--edd-default-line-height);letter-spacing: var(--edd-default-letter-spacing);}.container-fluid", shadowSelector, " {background-color: #ffffff;}.edd-form-information", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .edd-mr-bottom-header", shadowSelector, " {margin-bottom: 30px;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 45px;}.edd-mr-top-bottom", shadowSelector, " {margin-top: 30px !important;margin-bottom: 30px !important;}h1", shadowSelector, ",h2", shadowSelector, ",h3", shadowSelector, ",h4", shadowSelector, ",h5", shadowSelector, ",h6", shadowSelector, ",button", shadowSelector, ",button", shadowSelector, " label", shadowSelector, " {font-family: var(--edd-secondary-font-family);}button", shadowSelector, " label", shadowSelector, " {color: var(--edd-primary-font-color);font-weight: normal;}a", shadowSelector, " {color: var(--edd-primary-color);background-image: -webkit-linear-gradient(right, var(--edd-primary-color) 50%, transparent 50%);background-image: -moz-linear-gradient(right, var(--edd-primary-color) 50%, transparent 50%);background-image: linear-gradient(to right, var(--edd-primary-color) 50%, transparent 50%);background-repeat: repeat-x;background-size: 2px 1px;background-position: center bottom 4%;background-origin: padding-box;text-decoration: none !important;}.form-select", shadowSelector, " {background-image: url('/sfsites/c/resource/ca_icons/caret-down-solid.svg') !important;}.white-background", shadowSelector, " {background-color: #fff;}.white-text", shadowSelector, " {color: #fff;}.edd-required", shadowSelector, " {color: var(--edd-danger-color);font-weight: bold;font-size: 20px;line-height: unset;}.form-group", shadowSelector, " {margin-bottom: unset;}.left-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0 0 28px;}.center-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0 0 20px;}.edd-form", shadowSelector, " .edd-link-bottom", shadowSelector, " {padding: 0 0 35px;}.edd-body", shadowSelector, " {min-height: 600px;}.required-label", shadowSelector, " {color: var(--edd-danger-color) !important;font-weight: bold;}.slds-form-element__help", shadowSelector, ",.slds-form-element__helper", shadowSelector, " {--bs-text-opacity: 1;color: rgba(var(--bs-danger-rgb), var(--bs-text-opacity)) !important;font-family: var(--edd-default-font-family) !important;font-size: var(--edd-default-font-size) !important;}input:not([type='checkbox'], [type='radio'])", shadowSelector, ",select", shadowSelector, " {height: 60px;border-radius: 15px;border-color: #888888;border: 1px solid #888888;margin-bottom: 8px;margin-top: 8px;}.form-control:focus", shadowSelector, ",.form-select:focus", shadowSelector, " {box-shadow: unset !important;}input:focus", shadowSelector, ",.edd-input:focus", shadowSelector, " {border: 2px solid #9746FF;outline: unset !important;}.edd-btn:focus", shadowSelector, " {}.edd-password-toggle", shadowSelector, " {float: right;font-size: 20px;cursor: pointer;display: flex;align-items: center;justify-content: unset;position: relative;width: 79px;color: #006892;line-height: 18px;}.ca-gov-icon-eye", shadowSelector, ':before {content: "\\e91f";color: #006892;font-size: 30px;line-height: 45px;}.ca-gov-icon-eye-slash', shadowSelector, " {color: #006892;font-size: 30px;}.card-default", shadowSelector, " {background-color: var(--edd-default-color);}.card-understated", shadowSelector, " {background-color: var(--edd-understated-color);}.card-error", shadowSelector, " {background-color: var(--edd-danger-color);color: white !important;}.card-success", shadowSelector, " {background-color: var(--edd-success-color);color: white !important;}.card-primary", shadowSelector, " {background-color: var(--edd-primary-color);color: white !important;}.card-warning", shadowSelector, " {background-color: var(--edd-warning-color);color: #333333 !important;}.card-understated2", shadowSelector, " {background-color: var(--edd-understated-color);}.card-style", shadowSelector, " {min-height: 2.625rem;font-size: 16px;padding-top: 0.5em;}.card-body", shadowSelector, " {font-size: 16px;}.card-default-border", shadowSelector, " {border-color: var(--edd-default-color);}.card-understated-border", shadowSelector, " {border-color: var(--edd-understated-color);}.card-error-border", shadowSelector, " {border-color: var(--edd-danger-color);}.card-success-border", shadowSelector, " {border-color: var(--edd-success-color);}.card-primary-border", shadowSelector, " {border-color: #17A2B8;}.card-warning-border", shadowSelector, " {border-color: var(--edd-warning-color);}.card-understated2-border", shadowSelector, " {border-color: var(--edd-understated-color);}.padding-after-icon", shadowSelector, " {padding-right: 0.5rem;}.edd-btn", shadowSelector, " {border-radius: 15px;min-height: 60px;padding: 15px 22px;}.edd-btn", shadowSelector, ",.edd-btn-large", shadowSelector, " {width: 100%;font-size: 21px;}.btn:focus", shadowSelector, " {border: none;}.edd-btn-primary", shadowSelector, " {color: var(--edd-primary-font-color);background-color: var(--edd-primary-color);border: 1px solid var(--edd-primary-color);}.edd-btn-primary:hover", shadowSelector, " {color: #fff;background-color: #035376;border: 1px solid #035376;}.edd-btn-secondary", shadowSelector, " {color: var(--edd-secondary-button-color);background-color: whitesmoke;border: 1px solid var(--edd-secondary-button-color);}.edd-btn-secondary:hover", shadowSelector, " {color: #02374e;background-color: #fff;border: 1px solid#000;}button", shadowSelector, " .edd-icon", shadowSelector, " {color: #ffff;font-size: 30px !important;padding-right: 13px;}.valid", shadowSelector, ",.valid", shadowSelector, " i", shadowSelector, ",.valid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-success-color);}.invalid", shadowSelector, ",.invalid", shadowSelector, " i", shadowSelector, ",.invalid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-danger-color);}@media only screen and (min-width : 300px) {.left-div-form", shadowSelector, " {margin: 31px 0 50px;}.bottom-footer", shadowSelector, " {text-align: center;}}@media only screen and (max-width : 400px) {.edd-btn", shadowSelector, " label", shadowSelector, " {word-break: break-word;}}@media only screen and (min-width : 768px) {.left-div-form", shadowSelector, " {margin: 42px 0 50px;}.edd-btn", shadowSelector, " {min-width: 8.125rem;width: auto;}.edd-btn-large", shadowSelector, " {min-height: 44px;height: auto;min-width: 220px;width: auto;}.bottom-footer", shadowSelector, " {text-align: start;}.help-links", shadowSelector, " li", shadowSelector, " {padding-right: 30px;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-right: 1rem !important;margin-bottom: 0.5rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-left: 1rem !important;margin-bottom: 0.5rem !important;}}@media only screen and (min-width : 1200px) {.button-style", shadowSelector, " {width: 30%;}.left-div-form", shadowSelector, " {margin: 40px 0 50px;}.w-max-content", shadowSelector, " {width: max-content;}}@media only screen and (min-width : 1440px) {.button-style", shadowSelector, " {width: 30%;}.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 9.5em 0em !important;}.left-div-form", shadowSelector, " {margin: 40px 0 50px;}ul.navbar-nav", shadowSelector, " li", shadowSelector, " {padding: 0em 2em 0em 2em;}.nav-icon", shadowSelector, " {font-size: 32px;}}@media screen and (max-width : 1680px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 8.4em 0em !important;}}@media screen and (max-width : 1440px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 5.5em 0em !important;}}@media screen and (max-width : 1366px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 4.5em 0em !important;}}@media screen and (max-width : 1280px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 1em 0em !important;}}@media screen and (max-width : 768px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0px 28px 0px 28px !important;}.help-links", shadowSelector, " {text-align: center;}.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, "::after {content: '|';padding: 5px;color: #fff;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 35px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 25px;}}@media screen and (min-width : 769px) {.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 45px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .language-link-div.edd-mr-bottom", shadowSelector, " {margin-bottom: 26px;}}@media only screen and (width:768px) {.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, "::after {content: '';}}input", shadowSelector, "::-ms-reveal {display: none;}.message-header", shadowSelector, " {font-size: 28.8px;}.message-body", shadowSelector, " {line-height: 40px;letter-spacing: 0.3px;}.edd-input-error", shadowSelector, " {box-sizing: border-box;border: 2px solid var(--edd-danger-color) !important;}@media only screen and (width:768px) {", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 18px !important;}}", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 20px !important;--lwc-heightInput: 60px !important;--slds-c-input-radius-border: 15px !important;--slds-c-input-color-border: #888888 !important;--lwc-colorBorderError: var(--edd-danger-color) !important;}", useActualHostSelector ? ":host .selectQuestion-combo" : hostSelector + " .selectQuestion-combo", shadowSelector, " {--slds-c-input-shadow: unset !important;}.icon-bgcolor", shadowSelector, " {background-color: #daa520;}.iconspace", shadowSelector, " {padding-right: 5px;}.pt-30", shadowSelector, " {padding-top: 30px;}.ft-inherit", shadowSelector, " {font-size: inherit;line-height: inherit;letter-spacing: inherit;}h1", shadowSelector, " {font-size: 36px;line-height: 44px;letter-spacing: 0.3px;}.help-text", shadowSelector, ",.intro-text", shadowSelector, ",.help-text", shadowSelector, ">*", shadowSelector, ",.intro-text", shadowSelector, ">*", shadowSelector, " {font-size: 24px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ",.body-text", shadowSelector, ",.body-text", shadowSelector, ">*", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}button", shadowSelector, ",button", shadowSelector, " label", shadowSelector, " {font-size: 21px;line-height: 26px;letter-spacing: 0.7px;}.req-text", shadowSelector, ",.req-text", shadowSelector, " *", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}@media only screen and (max-width : 769px) {h1", shadowSelector, " {font-size: 32px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ", .help-text", shadowSelector, ", .intro-text", shadowSelector, ", .body-text", shadowSelector, ", .help-text", shadowSelector, ">*", shadowSelector, ", .intro-text", shadowSelector, ">*", shadowSelector, ", .body-text", shadowSelector, ">*", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.1px;}.edd-grp-btn-bottom", shadowSelector, " {margin-bottom: 1rem;}}.form-control-label", shadowSelector, " {line-height: 30px;}.text-danger", shadowSelector, " {color: #D24532 !important;line-height: 24px;}.skip-link", shadowSelector, " {position: absolute;top: -2px;z-index: 9999;font-size: 15px;margin-left: 10px;background: #fffbfb;border-bottom-right-radius: 5px;padding: 0 8px;left: 50% !important;transform: translate(-50%, -100%);clip: unset;border-bottom-left-radius: 5px;}.skip-link:focus", shadowSelector, " {transform: translate(-50%, 0%);}.skip-link:hover", shadowSelector, " {color: var(--edd-default-font-color);text-decoration: underline !important;}h1:focus-visible", shadowSelector, " {outline: unset;}.main-content", shadowSelector, ' {min-height: unset;}[type="checkbox"]:not(:checked)', shadowSelector, ',[type="checkbox"]:checked', shadowSelector, ' {position: absolute;left: -9999px;}[type="checkbox"]:not(:checked)', shadowSelector, "+label", shadowSelector, ',[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, ' {display: inline-block;margin-left: 0.5rem;}[type="checkbox"]:not(:checked)', shadowSelector, "+label", shadowSelector, ':before,[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, `:before {content: '';position: absolute;left: 0px;top: 7px;width: 25px;height: 25px;border: 2px solid #888888;background: #ffffff;border-radius: 2px;box-shadow: inset 0 1px 3px rgba(0, 0, 0, .1);}[type="checkbox"]:not(:checked)`, shadowSelector, "+label", shadowSelector, ':after,[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, `:after {content: '';position: absolute;top: 9px;left: 8px;font-size: 20px;line-height: 1.2;color: #0070D2;transition: all .2s;font-weight: bold;transform: rotate(45deg) !important;height: 15px;width: 9px;border-bottom: 4px solid #0070D2;border-right: 4px solid #0070D2;}[type="checkbox"]:not(:checked)`, shadowSelector, "+label", shadowSelector, ':after {opacity: 0;transform: scale(0);}[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, ':after {opacity: 1;transform: scale(1);}[type="checkbox"]:disabled:not(:checked)', shadowSelector, "+label", shadowSelector, ':before,[type="checkbox"]:disabled:checked', shadowSelector, "+label", shadowSelector, ':before {box-shadow: none;border-color: #888888;background-color: #dddddd;}[type="checkbox"]:disabled:checked', shadowSelector, "+label", shadowSelector, ':after {color: #999999;}[type="checkbox"]:disabled', shadowSelector, "+label", shadowSelector, " {color: #aaaaaa;}.noBottomMargin", shadowSelector, " {margin-bottom: 0 !important;}*", shadowSelector, " {font-family: 'Source Sans Pro', sans-serif;font-size: 16px;line-height: 17px;}footer", shadowSelector, " {font-size: 16px;}.bottom-footer", shadowSelector, " {background-color: #EFEFEF;color: #333;}.social-icons", shadowSelector, " li", shadowSelector, " a", shadowSelector, " {font-size: 25px;}.social-icons", shadowSelector, " li", shadowSelector, " {padding: 7px;}footer", shadowSelector, " ul", shadowSelector, " li", shadowSelector, " {list-style: none;display: inline;}.top-footer", shadowSelector, " ul", shadowSelector, " li", shadowSelector, " a", shadowSelector, ",.mobile-help-links", shadowSelector, " p", shadowSelector, " a", shadowSelector, " {text-decoration: none;color: #fff;background-image: none;transition: all 0.25s;}.top-footer", shadowSelector, " ul", shadowSelector, " li", shadowSelector, " a", shadowSelector, " span", shadowSelector, " {text-decoration: none;color: #fff;font-size: 25px;}.top-footer", shadowSelector, " {background-color: #222222;color: #fff;}.desktop", shadowSelector, " .help-links", shadowSelector, " li", shadowSelector, " a:hover", shadowSelector, " {color: var(--edd-warning-color);text-decoration: underline !important;}.desktop", shadowSelector, " .help-links", shadowSelector, " li", shadowSelector, " a:focus", shadowSelector, ",.mobile-help-links", shadowSelector, " li", shadowSelector, " a:focus", shadowSelector, ",.mobile-help-links", shadowSelector, " p", shadowSelector, " a:focus", shadowSelector, " {color: var(--edd-warning-color) !important;text-decoration: underline !important;outline: 5px auto -webkit-focus-ring-color;transition: unset !important;}.mobile-help-links", shadowSelector, " li", shadowSelector, " a:hover", shadowSelector, ",.mobile-help-links", shadowSelector, " p", shadowSelector, " a:hover", shadowSelector, " {outline: unset !important;color: var(--edd-warning-color) !important;text-decoration: underline !important;}@media only screen and (max-width : 769px) {*", shadowSelector, " {line-height: auto;}.d-inline-block", shadowSelector, " {line-height: 32px;}}"].join("");
  }
  var globalFooter_default = [stylesheet11];

  // myedd-app/modules/c/globalFooter/globalFooter.html
  var $fragment19 = parseFragment`<footer${3}><div class="top-footer p-3${0}"${2}><div class="container${0}"${2}><div class="row${0}"${2}><div class="d-flex desktop justify-content-between align-items-center${0}"${2}><ul class="px-0 help-links mb-0 text-sm-center d-none d-sm-none d-md-inline${0}"${2}><li${3}><a href="javascript:void(0)"${3}>${"t8"}</a></li><li${3}><a href="javascript:void(0)"${3}>${"t11"}</a></li><li${3}><a href="javascript:void(0)"${3}>${"t14"}</a></li><li${3}><a href="javascript:void(0)"${3}>${"t17"}</a></li></ul><ul class="social-icons mb-0 d-none${0}"${2}><li${3}><a href="javascript:void(0)"${3}><span class="ca-gov-icon-facebook${0}" aria-hidden="true"${2}></span><span class="visually-hidden${0}"${2}>Facebook</span></a></li><li${3}><a href="javascript:void(0)"${3}><span class="ca-gov-icon-twitter${0}" aria-hidden="true"${2}></span><span class="visually-hidden${0}"${2}>Twitter</span></a></li><li${3}><a href="javascript:void(0)"${3}><span class="ca-gov-icon-linkedin${0}" aria-hidden="true"${2}></span><span class="visually-hidden${0}"${2}>Linkedin</span></a></li><li${3}><a href="javascript:void(0)"${3}><span class="ca-gov-icon-instagram${0}" aria-hidden="true"${2}></span><span class="visually-hidden${0}"${2}>Instagram</span></a></li><li${3}><a href="javascript:void(0)"${3}><span class="ca-gov-icon-youtube${0}" aria-hidden="true"${2}></span><span class="visually-hidden${0}"${2}>Youtube</span></a></li></ul></div><div class="mobile-help-links d-md-none d-lg-none${0}"${2}><p class="text-center mb-2${0}"${2}><a href="javascript:void(0)"${3}>${"t47"}</a></p><ul class="help-links mb-0 text-sm-center${0}"${2}><li class="d-inline-block${0}"${2}><a href="javascript:void(0)"${3}>${"t51"}</a></li><li class="d-inline-block${0}"${2}><a href="javascript:void(0)"${3}>${"t54"}</a></li><li class="d-inline-block${0}"${2}><a href="javascript:void(0)"${3}>${"t57"}</a></li></ul></div></div></div></div><div class="bottom-footer p-3${0}"${2}><div class="container${0}"${2}><span${3}>${"t61"}</span></div></div></footer>`;
  function tmpl13($api, $cmp, $slotset, $ctx) {
    const { b: api_bind, d: api_dynamic_text, sp: api_static_part, st: api_static_fragment } = $api;
    const { _m0, _m1, _m2, _m3, _m4, _m5, _m6, _m7 } = $ctx;
    return [api_static_fragment($fragment19, 1, [api_static_part(7, {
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
  var globalFooter_default2 = registerTemplate(tmpl13);
  tmpl13.stylesheets = [];
  tmpl13.stylesheetToken = "lwc-1s7ala18p6c";
  if (globalFooter_default) {
    tmpl13.stylesheets.push.apply(tmpl13.stylesheets, globalFooter_default);
  }
  if (empty_scoped_default) {
    tmpl13.stylesheets.push.apply(tmpl13.stylesheets, empty_scoped_default);
  }
  freezeTemplate(tmpl13);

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
  var __lwc_component_class_internal13 = registerComponent(GlobalFooter, {
    tmpl: globalFooter_default2,
    sel: "c-global-footer",
    apiVersion: 66
  });
  var globalFooter_default3 = __lwc_component_class_internal13;

  // myedd-app/modules/c/scpLogin/scpLogin.html
  var $fragment110 = parseFragment`<div aria-live="assertive" role="status" class="slds-assistive-text${0}" data-id="srAnnouncer"${2}></div>`;
  var $fragment27 = parseFragment`<a href="javascript:void(0)" class="skip-link${0}"${2}>Skip to Main Content</a>`;
  var $fragment35 = parseFragment`<div class="login-image-container${0}"${2}><img class="loginleftimg${0}"${"a1:src"} alt${2}><img class="swoosh${0}"${"a2:src"} alt${2}><div class="login-text-overlay${0}"${2}><div class="message-container${0}"${2}><div class="welcome-message-container${0}"${2}><h1 class="comp-header${0}" data-id="skip-content"${2}>${"t7"}</h1></div><div class="body-message-container${0}"${2}><p class="help-text edd-mr-bottom white-font${0}"${2}>${"t10"}</p></div></div></div></div>`;
  var $fragment43 = parseFragment`<h1 class="comp-header d-lg-none d-md-block d-sm-block${0}" data-id="skip-content"${2}>${"t1"}</h1>`;
  var $fragment53 = parseFragment`<p class="help-text edd-mr-bottom d-lg-none d-md-block d-none${0}"${2}>${"t1"}</p>`;
  var $fragment63 = parseFragment`<h2 class="login-title d-lg-block d-md-block d-none${0}"${2}>${"t1"}</h2>`;
  var $fragment72 = parseFragment`<p class="help-text edd-mr-bottom d-md-none${0}"${2}>${"t1"}</p>`;
  var $fragment82 = parseFragment`<h2 class="login-title d-md-none${0}"${2}>${"t1"}</h2>`;
  var $fragment9 = parseFragment`<a href="javascript:void(0)" class="language-link forget-pwd${0}"${2}>${"t1"}</a>`;
  var $fragment10 = parseFragment`<div class="form-element edd-mr-bottom${0}"${2}><button type="submit" class="edd-btn edd-btn-primary${0}"${2}>${"t2"}</button></div>`;
  var $fragment11 = parseFragment`<p class="text-size${0}"${2}>${"t1"}</p>`;
  var $fragment122 = parseFragment`<div class="form-element${0}"${2}><button class="edd-btn edd-btn-secondary${0}"${2}>${"t2"}</button></div>`;
  var $fragment132 = parseFragment`<div class="illustration-height${0}"${2}></div>`;
  var $fragment142 = parseFragment`<div class="edd-mr-bottom language-link-div${0}"${2}><a class="language-link fw-bold${0}" href="javascript:void(0)"${2}>${"t2"}</a></div>`;
  var $fragment152 = parseFragment`<h1 class="edd-mr-bottom error-or-email-expired comp-header${0}" tabindex="0"${2}>${"t1"}</h1>`;
  var $fragment162 = parseFragment`<div class="edd-mr-bottom language-link-div${0}"${2}><a class="language-link fw-bold${0}" href="javascript:void(0)"${2}>${"t2"}</a></div>`;
  var $fragment172 = parseFragment`<h1 class="edd-mr-bottom error-or-email-expired comp-header${0}" tabindex="0"${2}>${"t1"}</h1>`;
  var $fragment182 = parseFragment`<p class="edd-mr-bottom intro-text${0}"${2}>${"t1"}</p>`;
  var $fragment192 = parseFragment`<div class="form-element${0}"${2}><button class="edd-btn edd-btn-primary${0}"${2}>${"t2"}</button></div>`;
  var $fragment20 = parseFragment`<div class="mobile-image-container d-block d-md-block d-lg-none${0}"${2}><img class="loginleftimg-sm d-block d-md-block d-lg-none${0}"${"a1:src"} alt${2}><img class="swoosh-sm d-block d-md-block d-lg-none${0}"${"a2:src"} alt${2}></div>`;
  var stc012 = {
    classMap: {
      "container": true
    },
    key: 6
  };
  var stc19 = {
    classMap: {
      "row": true,
      "justify-content-md-center": true,
      "edd-body": true
    },
    key: 7
  };
  var stc25 = {
    classMap: {
      "col": true,
      "col-lg-6": true,
      "col-content": true,
      "left-section": true,
      "d-none": true,
      "d-lg-block": true
    },
    key: 8
  };
  var stc35 = {
    key: 9
  };
  var stc45 = {
    classMap: {
      "edd-form-information": true
    },
    key: 10
  };
  var stc54 = {
    classMap: {
      "col": true,
      "col-lg-6": true,
      "col-sm-12": true,
      "col-md-12": true,
      "col-content": true,
      "right-section": true
    },
    key: 13
  };
  var stc63 = {
    key: 18
  };
  var stc72 = {
    classMap: {
      "edd-form-information": true,
      "error-info-desktop": true
    },
    key: 21
  };
  var stc82 = {
    classMap: {
      "edd-mr-top-bottom": true
    },
    attrs: {
      "data-id": "errorCard"
    },
    key: 22
  };
  var stc92 = {
    classMap: {
      "edd-mr-top-bottom": true
    },
    attrs: {
      "data-id": "successCard"
    },
    key: 24
  };
  var stc102 = {
    classMap: {
      "edd-mr-top-bottom": true
    },
    attrs: {
      "data-id": "alreadyRegCard"
    },
    key: 26
  };
  var stc112 = {
    classMap: {
      "edd-mr-top-bottom": true
    },
    attrs: {
      "data-id": "systemMaintCard"
    },
    key: 28
  };
  var stc122 = {
    classMap: {
      "edd-form": true
    },
    key: 34
  };
  var stc132 = {
    classMap: {
      "form-element": true,
      "edd-mr-bottom": true
    },
    key: 35
  };
  var stc142 = {
    "data-comp": "email-input"
  };
  var stc152 = {
    classMap: {
      "form-element": true,
      "edd-mr-bottom": true
    },
    key: 37
  };
  var stc162 = {
    "data-comp": "password-input"
  };
  var stc172 = {
    classMap: {
      "col": true,
      "col-lg-5": true,
      "offset-lg-1": true
    },
    key: 49
  };
  var stc182 = {
    classMap: {
      "edd-form-information": true
    },
    key: 50
  };
  var stc192 = {
    classMap: {
      "edd-mr-bottom": true,
      "intro-text": true
    },
    key: 55
  };
  function tmpl14($api, $cmp, $slotset, $ctx) {
    const { st: api_static_fragment, b: api_bind, sp: api_static_part, c: api_custom_element, ncls: api_normalize_class_name, d: api_dynamic_text, h: api_element, gid: api_scoped_id } = $api;
    const { _m0, _m1, _m2, _m3, _m4, _m5, _m6, _m7, _m8, _m9, _m10, _m11, _m12 } = $ctx;
    return [api_static_fragment($fragment110, 1), api_static_fragment($fragment27, 3, [api_static_part(0, {
      on: _m1 || ($ctx._m1 = {
        "click": api_bind($cmp.handleSkipLink)
      })
    }, null)]), api_custom_element("c-global-header", globalHeader_default3, {
      key: 4,
      on: _m2 || ($ctx._m2 = {
        "trackmodal": api_bind($cmp.handleModal)
      })
    }), api_element("div", {
      className: api_normalize_class_name($cmp.loginBgClass),
      key: 5
    }, [api_element("div", stc012, [api_element("div", stc19, [$cmp.showLogin ? api_element("div", stc25, [api_element("div", stc35, [api_element("div", stc45, [$cmp.showLogin ? api_static_fragment($fragment35, 12, [api_static_part(1, {
      attrs: {
        "src": $cmp.loginleftimg
      }
    }, null), api_static_part(2, {
      attrs: {
        "src": $cmp.whiteSwoosh
      }
    }, null), api_static_part(7, null, api_dynamic_text($cmp.label.Benefits_Portal)), api_static_part(10, null, api_dynamic_text($cmp.label.Welcome_Message))]) : null])])]) : null, $cmp.showLogin ? api_element("div", stc54, [api_static_fragment($fragment43, 15, [api_static_part(1, null, api_dynamic_text($cmp.label.Benefits_Portal))]), api_static_fragment($fragment53, 17, [api_static_part(1, null, api_dynamic_text($cmp.label.Welcome_Message))]), api_element("div", stc63, [api_static_fragment($fragment63, 20, [api_static_part(1, null, api_dynamic_text($cmp.label.Login))]), api_element("div", stc72, [$cmp.showError ? api_element("div", stc82, [api_custom_element("c-card", card_default3, {
      props: {
        "type": $cmp.cardType,
        "header": $cmp.label.Login_Failed_Header,
        "body": $cmp.label.Invalid_Login_Error_Note
      },
      key: 23
    })]) : null, $cmp.showSuccess ? api_element("div", stc92, [api_custom_element("c-card", card_default3, {
      props: {
        "type": $cmp.cardType,
        "header": $cmp.label.successHeader,
        "body": $cmp.label.successMsg
      },
      key: 25
    })]) : null, $cmp.showAlreadyRegister ? api_element("div", stc102, [api_custom_element("c-card", card_default3, {
      props: {
        "type": $cmp.cardType,
        "header": $cmp.label.alreadyRegHeader,
        "body": $cmp.label.alreadyRegMsg
      },
      key: 27
    })]) : null, $cmp.showSystemMaintenance ? api_element("div", stc112, [api_custom_element("c-card", card_default3, {
      props: {
        "type": $cmp.cardType,
        "header": $cmp.label.myEDDMaintenance,
        "body": $cmp.label.myEDDMaintenance_Content
      },
      key: 29
    })]) : null]), api_static_fragment($fragment72, 31, [api_static_part(1, null, api_dynamic_text($cmp.label.Welcome_Message))]), api_static_fragment($fragment82, 33, [api_static_part(1, null, api_dynamic_text($cmp.label.Login))]), api_element("div", stc122, [api_element("div", stc132, [api_custom_element("c-input-email", inputEmail_default3, {
      attrs: stc142,
      props: {
        "name": "email",
        "label": $cmp.label.Email,
        "id": api_scoped_id("email-input"),
        "placeholder": "",
        "alertText": $cmp.emailAlertText,
        "required": $cmp.booleanFalse,
        "exclude": $cmp.booleanTrue
      },
      key: 36,
      on: _m3 || ($ctx._m3 = {
        "change": api_bind($cmp.handleChange)
      })
    })]), api_element("div", stc152, [api_custom_element("c-input-password", inputPassword_default3, {
      attrs: stc162,
      props: {
        "name": "Login password",
        "label": $cmp.label.Password,
        "id": api_scoped_id("password-input"),
        "placeholder": "",
        "validateSet": $cmp.booleanFalse,
        "required": $cmp.booleanFalse,
        "exclude": $cmp.booleanTrue
      },
      key: 38,
      on: _m4 || ($ctx._m4 = {
        "change": api_bind($cmp.handleChange)
      })
    }), api_static_fragment($fragment9, 40, [api_static_part(0, {
      on: _m6 || ($ctx._m6 = {
        "click": api_bind($cmp.handleForgotPasswordPage)
      })
    }, null), api_static_part(1, null, api_dynamic_text($cmp.label.Forgot_your_password))])]), api_static_fragment($fragment10, 42, [api_static_part(1, {
      on: _m7 || ($ctx._m7 = {
        "click": api_bind($cmp.handleLogin)
      })
    }, null), api_static_part(2, null, api_dynamic_text($cmp.label.Login))]), api_static_fragment($fragment11, 44, [api_static_part(1, null, api_dynamic_text($cmp.label.Don_t_have_an_account))]), api_static_fragment($fragment122, 46, [api_static_part(1, {
      on: _m8 || ($ctx._m8 = {
        "click": api_bind($cmp.handleSubmit)
      })
    }, null), api_static_part(2, null, api_dynamic_text($cmp.label.Create_Account))]), api_static_fragment($fragment132, 48)])])]) : null, !$cmp.showLogin ? api_element("div", stc172, [api_element("div", stc182, [$cmp.showExpiryMsg ? api_static_fragment($fragment142, 52, [api_static_part(1, {
      on: _m9 || ($ctx._m9 = {
        "click": api_bind($cmp.changeLanguage)
      })
    }, null), api_static_part(2, null, api_dynamic_text($cmp.displayLanguage))]) : null, $cmp.showExpiryMsg ? api_static_fragment($fragment152, 54, [api_static_part(1, null, api_dynamic_text($cmp.label.Security_Question_Error_Message_Header))]) : null, $cmp.showExpiryMsg ? api_element("p", stc192, [api_custom_element("lightning-formatted-rich-text", formattedRichText_default3, {
      props: {
        "value": $cmp.label.registration_failure_card
      },
      key: 56
    })]) : null, $cmp.showExpiryMsg ? api_custom_element("c-card", card_default3, {
      props: {
        "type": $cmp.cardTypeExp,
        "header": $cmp.label.expiredHeader,
        "body": $cmp.cardMessageExp
      },
      key: 57
    }) : null, $cmp.showExpired ? api_static_fragment($fragment162, 59, [api_static_part(1, {
      on: _m10 || ($ctx._m10 = {
        "click": api_bind($cmp.changeLanguage)
      })
    }, null), api_static_part(2, null, api_dynamic_text($cmp.displayLanguage))]) : null, $cmp.showExpired ? api_static_fragment($fragment172, 61, [api_static_part(1, null, api_dynamic_text($cmp.label.Exp_Email_Confirmation_Email_Expired))]) : null, $cmp.showExpired ? api_static_fragment($fragment182, 63, [api_static_part(1, null, api_dynamic_text($cmp.label.ExpMsg))]) : null, $cmp.showRegistration ? api_static_fragment($fragment192, 65, [api_static_part(1, {
      on: _m11 || ($ctx._m11 = {
        "click": api_bind($cmp.handleSubmit)
      })
    }, null), api_static_part(2, null, api_dynamic_text($cmp.label.Create_Account))]) : null])]) : null])]), $cmp.showLogin ? api_static_fragment($fragment20, 67, [api_static_part(1, {
      attrs: {
        "src": $cmp.loginleftimg
      }
    }, null), api_static_part(2, {
      attrs: {
        "src": $cmp.whiteSwoosh
      }
    }, null)]) : null]), api_custom_element("c-global-footer", globalFooter_default3, {
      key: 68,
      on: _m12 || ($ctx._m12 = {
        "trackmodal": api_bind($cmp.handleModal)
      })
    })];
  }
  var scpLogin_default2 = registerTemplate(tmpl14);
  tmpl14.stylesheets = [];
  tmpl14.stylesheetToken = "lwc-115mr80lka4";
  if (scpLogin_default) {
    tmpl14.stylesheets.push.apply(tmpl14.stylesheets, scpLogin_default);
  }
  if (empty_scoped_default) {
    tmpl14.stylesheets.push.apply(tmpl14.stylesheets, empty_scoped_default);
  }
  freezeTemplate(tmpl14);

  // myedd-app/modules/lightning/platformResourceLoader/platformResourceLoader.js
  var loaded = /* @__PURE__ */ new Map();
  function loadStyle(_component, url) {
    if (loaded.has(url)) return loaded.get(url);
    const done = new Promise((resolve, reject) => {
      const link = document.createElement("link");
      link.href = url;
      link.charset = "utf-8";
      link.type = "text/css";
      link.rel = "stylesheet";
      link.addEventListener("load", () => resolve());
      link.addEventListener("error", () => reject(new Error(`could not load ${url}`)));
      document.head.appendChild(link);
    });
    loaded.set(url, done);
    return done;
  }
  var resourceUrl = {
    dropdown_ovrrides: "/resource/1773980442000/dropdown_ovrrides",
    custom_lightning_input_css: "/resource/1687340227000/custom_lightning_input_css",
    // No saved copy of the login page gives this folder's stamp; this one is a stand-in.
    ca_images_login: "/resource/1700000000000/ca_images_login"
  };

  // myedd-app/modules/c/scpLogin/scpLogin.js
  var empty = (v) => v == null || v === "" || v === "undefined";
  var ScpLogin = class extends LightningElement {
    constructor(...args) {
      super(...args);
      this.value = "";
      this.passwordValue = "";
      this.emailAlertText = void 0;
      this.booleanFalse = false;
      this.booleanTrue = true;
      this.showError = false;
      this.cardType = void 0;
      this.cardTypeExp = void 0;
      this.cardMessageExp = void 0;
      this.showLogin = true;
      this.showRegistration = false;
      this.showExpiryMsg = false;
      this.showSuccess = false;
      this.showExpired = false;
      this.showAlreadyRegister = false;
      this.languageChosen = void 0;
      this.runOnce = true;
      this.currentRecordId = void 0;
      this.decodedEmail = void 0;
      this.showSystemMaintenance = false;
      this.systemOutage = void 0;
      this.userEmailsToTrack = void 0;
      this.uniqueId = void 0;
      this.isModalActive = false;
      this.authenticationFailedRecovery = "Authentication failed";
      this.skipLinkTriggered = void 0;
      this.scrollingToCard = false;
      this.displayLanguage = void 0;
      this.label = {
        Email: labels_default.Email,
        Password: labels_default.Password,
        Login: labels_default.Login,
        Forgot_your_password: labels_default.Forgot_your_password,
        Don_t_have_an_account: labels_default.Don_t_have_an_account,
        Create_Account: labels_default.Create_Account,
        English_Chosen: labels_default.English_Chosen,
        Spanish_Chosen: labels_default.Spanish_Chosen,
        Welcome_Message: labels_default.Welcome_Message,
        Benefits_Portal: labels_default.Benefits_Portal,
        ExpHeader: labels_default.Registration_Expired_Header,
        ExpMsg: labels_default.Registration_Expired,
        successMsg: labels_default.Registration_Success,
        successHeader: labels_default.Registration_Success_Header,
        expiredHeader: labels_default.Registration_Expired_Note_Header,
        expiredMsg: labels_default.Registration_Expired_Note,
        alreadyRegMsg: labels_default.Registration_Registered,
        alreadyRegHeader: labels_default.Registration_Registered_Header,
        Invalid_Login_Error_Note: labels_default.Invalid_Login_Error_Note,
        Login_Failed_Header: labels_default.Login_Failed_Header,
        Security_Question_Error_Message_Header: labels_default.Security_Question_Error_Message_Header,
        registration_failure_card: labels_default.registration_failure_card,
        Exp_Email_Confirmation_Email_Expired: labels_default.Exp_Email_Confirmation_Email_Expired,
        myEDDMaintenance: labels_default.myEDDMaintenance,
        myEDDMaintenance_Content: labels_default.myEDDMaintenance_Content
      };
      this.loginleftimg = resourceUrl.ca_images_login + "/myEDD_Homepage_1.jpg";
      this.whiteSwoosh = resourceUrl.ca_images_login + "/myEDD_WhiteSwoosh.svg";
      this.languageMap = /* @__PURE__ */ new Map();
    }
    get loginBgClass() {
      return this.showLogin ? "login-bg main-content" : "login-bg-non main-content";
    }
    navigateToURL(href) {
      const url = new URL(href, window.location.origin);
      window.open(url.pathname + url.search + url.hash, "_self");
    }
    async connectedCallback() {
      this.resetLocalStorage();
      byPassGmailValidation().then((data) => this.wiredSystemMaintenance({
        data
      })).catch(() => {
      });
      const here = new URL(window.location.href);
      const params = here.searchParams;
      const redirectUrl = params.get("redirectUrl");
      if (redirectUrl != null && redirectUrl.length > 0) window.localStorage.setItem("redirectUrl", redirectUrl);
      if (here.toString().includes("idflag")) window.localStorage.setItem("checkST", true);
      const language = params.get("language");
      if (language == null || language.length === 0) {
        here.searchParams.set("language", "en_US");
        this.navigateToURL(here.href);
      }
      this.languageChosen = language != null && language.length > 0 ? language : "en_US";
      this.handleSupportedLanguageDetails();
      switch (params.get("RegStatus")) {
        case "Expired":
          this.showLogin = false;
          this.cardType = "error";
          this.showExpired = true;
          this.showRegistration = true;
          break;
        case "Success":
          this.showLogin = true;
          this.cardType = "success";
          this.showSuccess = true;
          break;
        case "Register":
          this.cardType = "success";
          this.showAlreadyRegister = true;
          this.showLogin = true;
          break;
        case "Error": {
          this.showLogin = false;
          this.userEmail = params.get("userEmail");
          this.currentRecordId = `${encodeURIComponent(this.userEmail)}`;
          const kept = window.sessionStorage.getItem(this.currentRecordId);
          if (kept == null || kept.length === 0) {
            const email = await decodeUserEmail({
              encodedEmail: this.currentRecordId,
              compName: "scpLogin.js"
            });
            this.decodedEmail = email;
            window.sessionStorage.setItem(this.currentRecordId, email);
          } else this.decodedEmail = kept;
          this.languageChosen = params.get("language");
          getExpiryDate({
            userEmail: this.decodedEmail,
            language: this.languageChosen
          }).then((message) => {
            this.cardMessageExp = message;
          });
          this.showExpiryMsg = true;
          this.cardTypeExp = "warning";
          break;
        }
        default:
      }
      const navigation = window.performance.getEntriesByType("navigation")[0];
      if (navigation && navigation.type === "reload") this.handleRefresh();
      this.backRefreshHandler = this.handleBackRefresh.bind(this);
      window.addEventListener("hashchange", this.backRefreshHandler);
    }
    handleBackRefresh() {
      const hash = (window.location.hash || "").replace(/^#/, "").split("&")[0];
      const status = new URL(window.location.href).searchParams.get("RegStatus");
      this.showLogin = true;
      this.showSuccess = false;
      this.showExpired = false;
      this.showAlreadyRegister = false;
      this.showError = false;
      if (hash === "invalid") {
        this.cardType = "error";
        this.showError = true;
      } else if (status === "Success") {
        this.cardType = "success";
        this.showSuccess = true;
      } else if (status === "Register") {
        this.cardType = "success";
        this.showAlreadyRegister = true;
      }
    }
    // A reload drops the "confirmed" notice from the address and from the page.
    handleRefresh() {
      const here = new URL(window.location.href);
      const status = here.searchParams.get("RegStatus");
      if (status !== "Success" && status !== "Register") return;
      here.searchParams.delete("RegStatus");
      window.history.replaceState({}, "", here.href);
      this.showLogin = true;
      this.showSuccess = false;
      this.showExpired = false;
      this.showAlreadyRegister = false;
      this.showError = false;
    }
    renderedCallback() {
      const heading = this.template.querySelector(".comp-header");
      if (heading != null) document.title = heading.innerHTML;
      if (this.runOnce) {
        this.runOnce = false;
        const submit = this.template.querySelector('button[type="submit"]');
        const email = this.template.querySelector("c-input-email");
        if (email != null) email.focusInput();
        document.addEventListener("keyup", (e) => {
          if ((e.keyCode === 13 || e.key === "Enter") && submit != null) {
            if (window.sessionStorage.getItem("isModalPopup") === "true") {
              window.sessionStorage.setItem("isModalPopup", false);
              return;
            }
            if (this.skipLinkTriggered) this.skipLinkTriggered = false;
            else submit.click();
          }
        });
      }
      if (this.showError || this.showSystemMaintenance) this.focusOnStatusCard();
    }
    wiredSystemMaintenance({
      data
    }) {
      if (!data) return;
      this.systemOutage = data;
      if (data.UserEmails_To_Exempt_from_Outage__c != null) this.userEmailsToTrack = data.UserEmails_To_Exempt_from_Outage__c.split(",");
    }
    /** An exempt email turns the outage off for this visit. */
    liftOutageFor(email) {
      if (this.systemOutage.Is_System_Outage__c && this.userEmailsToTrack != null && this.userEmailsToTrack.includes(email)) {
        this.systemOutage = {
          ...this.systemOutage,
          Is_System_Outage__c: false
        };
      }
    }
    showMaintenance() {
      this.cardType = "error";
      this.showSystemMaintenance = true;
      this.focusOnStatusCard();
    }
    // Create Account.
    handleSubmit(e) {
      if (e) e.preventDefault();
      if (!this.showRegistration) this.liftOutageFor(this.template.querySelector("c-input-email").value);
      if (this.systemOutage.Is_System_Outage__c) this.showMaintenance();
      else openSitePage("/s/scpregistration?language=" + this.languageChosen);
    }
    handleChange(e) {
      this.showError = false;
      if (e.detail.name === "email") this.value = e.detail.emailFieldValue;
      if (e.detail.name === "Login password") this.passwordValue = e.detail.userPassword;
    }
    showLoginFailed() {
      this.cardType = "error";
      this.showSuccess = false;
      this.showExpired = false;
      this.showAlreadyRegister = false;
      this.showError = true;
      window.location.assign("#invalid");
    }
    handleLogin() {
      this.showError = false;
      const email = this.template.querySelector("c-input-email").value;
      const field = this.template.querySelector("c-input-password").value;
      const password = field != null && field.length > 0 ? field : this.passwordValue;
      if (empty(email) || empty(password)) {
        if (this.systemOutage.Is_System_Outage__c) return void this.showMaintenance();
        this.showLoginFailed();
        this.showSystemMaintenance = false;
        return void this.focusOnStatusCard();
      }
      this.liftOutageFor(email);
      if (this.systemOutage.Is_System_Outage__c) return void this.showMaintenance();
      let deviceToken = this.getCookie("deviceToken");
      encodePassword({
        userPassword: password
      }).then((encoded) => {
        if (encoded !== "Error") window.localStorage.setItem("oldPassword", encoded);
      });
      if (deviceToken == null || deviceToken === "" || deviceToken.length === 0) {
        const made = crypto.randomUUID().replaceAll("-", "");
        const expires = /* @__PURE__ */ new Date();
        expires.setFullYear(expires.getFullYear() + 1);
        document.cookie = "deviceToken=" + made + ";expires=" + expires.toUTCString() + ";path=/;secure;SameSite;";
        deviceToken = made;
      }
      dologin({
        username: email,
        password,
        deviceToken
      }).then((r) => {
        if (r?.hashEmail) window.sessionStorage.setItem(r.hashEmail, email);
        if (r.status === "SUCCESS" && r.sessionToken != null && r.sessionToken.length > 0) {
          if (r.defaultLanguage != null && r.defaultLanguage.length > 0) this.languageChosen = r.defaultLanguage;
          window.sessionStorage.setItem(email, r.sessionToken);
          window.localStorage.setItem("sessionToken", r.sessionToken);
          window.localStorage.setItem("oktaUserId", r.oktaUserId);
          window.localStorage.setItem("hashEmail", r.hashEmail);
          const redirectUrl = window.localStorage.getItem("redirectUrl");
          if (redirectUrl != null && redirectUrl.length > 0) {
            this.handleHomePageRedirection(r.sessionToken, r.oktaUserId, null);
          } else if (r.secQuestion === true) {
            this.handleHomePageRedirection(r.sessionToken, r.oktaUserId, this.languageChosen);
          } else {
            openSitePage("/s/securityquestion?language=" + this.languageChosen + "&userEmail=" + r.hashEmail + "&sessionToken=" + r.sessionToken + "&token=" + r.securityQuestionToken + "#mfacheck");
          }
        } else if (r.status === "MFA_REQUIRED") {
          if (r.defaultLanguage != null && r.defaultLanguage.length > 0) this.languageChosen = r.defaultLanguage;
          window.localStorage.setItem("securityQuestion", r.secQuestion);
          this.navigateToMFAChallenge(r.hashEmail, r.stateToken);
        } else if (r.status === "LOCKED_OUT" || r?.errorSummary?.includes(this.authenticationFailedRecovery) && r?.recovery) {
          this.resetLocalStorage();
          window.sessionStorage.setItem(r.hashEmail, email);
          this.navigateToAccountLocked(r.hashEmail);
        } else if (r.status === "PASSWORD_EXPIRED") {
          if (r.defaultLanguage != null && r.defaultLanguage.length > 0) this.languageChosen = r.defaultLanguage;
          this.navigateToPasswordExpired(r.hashEmail, r.stateToken);
        } else if (r.status === "IN_MAINTENANCE_MODE") {
          this.cardType = "error";
          this.showSystemMaintenance = true;
        }
      }).catch(() => {
        this.showLoginFailed();
        this.focusOnStatusCard();
      });
    }
    /** Scroll to the status card, focus it, and read it out. */
    focusOnStatusCard() {
      if (this.scrollingToCard) return;
      this.scrollingToCard = true;
      const announcer = this.template.querySelector('[data-id="srAnnouncer"]');
      if (!announcer) {
        this.scrollingToCard = false;
        return;
      }
      let cards = [];
      let header = "";
      let body = "";
      if (this.showError) {
        cards = Array.from(this.template.querySelectorAll('[data-id="errorCard"]'));
        header = this.label.Login_Failed_Header;
        body = this.label.Invalid_Login_Error_Note;
      } else if (this.showSystemMaintenance) {
        cards = Array.from(this.template.querySelectorAll('[data-id="systemMaintCard"]'));
        header = this.label.myEDDMaintenance;
        body = this.label.myEDDMaintenance_Content;
      }
      const card = cards.find((c2) => c2.offsetHeight > 0);
      if (!card) {
        requestAnimationFrame(() => {
          this.scrollingToCard = false;
          this.focusOnStatusCard();
        });
        return;
      }
      const top = (window.pageYOffset || document.documentElement.scrollTop) + card.getBoundingClientRect().top - 70;
      window.scrollTo({
        top,
        behavior: "smooth"
      });
      setTimeout(() => {
        card.setAttribute("tabindex", "-1");
        card.focus({
          preventScroll: true
        });
        setTimeout(() => {
          announcer.textContent = "";
          setTimeout(() => {
            announcer.textContent = `${header}. ${body}`;
          }, 150);
        }, 50);
        this.scrollingToCard = false;
      }, 600);
    }
    navigateToMFAChallenge(hashEmail, stateToken) {
      window.localStorage.removeItem("factorid");
      window.localStorage.removeItem("factor");
      window.localStorage.removeItem("factordetail");
      openSitePage("/s/scpmfachallenge?language=" + this.languageChosen + "&stateToken=" + stateToken + "&userEmail=" + hashEmail);
    }
    navigateToAccountLocked(hashEmail) {
      openSitePage("/s/scpaccountlocked?language=" + this.languageChosen + "&userEmail=" + hashEmail);
    }
    navigateToPasswordExpired(hashEmail, stateToken) {
      openSitePage("/s/scppasswordexpired?language=" + this.languageChosen + "&statetoken=" + stateToken + "&userEmail=" + hashEmail);
    }
    navigateToMFASecurityQuestion(hashEmail) {
      openSitePage("/s/securityquestion?language=" + this.languageChosen + "&userEmail=" + hashEmail);
    }
    getCookie(name) {
      const prefix = name + "=";
      for (let part of decodeURIComponent(document.cookie).split(";")) {
        while (part.charAt(0) === " ") part = part.substring(1);
        if (part.indexOf(prefix) === 0) return part.substring(prefix.length, part.length);
      }
      return "";
    }
    handleForgotPasswordPage() {
      this.liftOutageFor(this.template.querySelector("c-input-email").value);
      if (this.systemOutage.Is_System_Outage__c) this.showMaintenance();
      else openSitePage("/s/scpforgotpassword?language=" + this.languageChosen);
    }
    handleSupportedLanguageDetails() {
      getSupportedLanguageList().then((rows) => {
        if (rows) for (const row of rows) this.languageMap.set(row.Language_Code__c, row);
      }).catch(() => {
      });
    }
    handleHomePageRedirection(sessionToken, userId, language) {
      const code = language != null && language.length > 0 ? language : new URL(window.location.href).searchParams.get("language");
      let sessionLanguage = "en-US";
      const row = this.languageMap.get(code);
      if (row != null && row !== "undefined" && row.Session_Language__c != null) sessionLanguage = row.Session_Language__c;
      window.localStorage.setItem("sessionLanguage", sessionLanguage);
      homePageRedirection({
        sessionToken,
        userId
      }).then((url) => openSitePage(url)).catch(() => {
        this.showAlreadyRegister = false;
        this.showSuccess = false;
      });
    }
    resetLocalStorage() {
      window.localStorage.clear();
      window.sessionStorage.clear();
    }
    makeUserSessionOut() {
      closeSessionWithId({
        uniqueNumber: this.uniqueId
      }).then((r) => {
        if (r && r.logoutViaSLO === true) openSitePage(r.logoutURL);
        else this.resetLocalStorage();
      }).catch(() => this.resetLocalStorage());
    }
    handleModal(e) {
      e.preventDefault();
      e.stopPropagation();
      this.isModalActive = e.detail;
      window.sessionStorage.setItem("isModalPopup", true);
    }
    handleSkipLink() {
      this.skipLinkTriggered = true;
      const heading = this.template.querySelector('h1[data-id="skip-content"]');
      if (heading === null) return;
      this.template.querySelector(".main-content").scrollIntoView({
        behavior: "smooth"
      });
      heading.focus();
    }
    /*LWC compiler v9.7.1*/
  };
  registerDecorators(ScpLogin, {
    fields: ["value", "passwordValue", "emailAlertText", "booleanFalse", "booleanTrue", "showError", "cardType", "cardTypeExp", "cardMessageExp", "showLogin", "showRegistration", "showExpiryMsg", "showSuccess", "showExpired", "showAlreadyRegister", "languageChosen", "runOnce", "currentRecordId", "decodedEmail", "showSystemMaintenance", "systemOutage", "userEmailsToTrack", "uniqueId", "isModalActive", "authenticationFailedRecovery", "skipLinkTriggered", "scrollingToCard", "displayLanguage", "label", "loginleftimg", "whiteSwoosh", "languageMap"]
  });
  var __lwc_component_class_internal14 = registerComponent(ScpLogin, {
    tmpl: scpLogin_default2,
    sel: "c-scp-login",
    apiVersion: 66
  });
  var scpLogin_default3 = __lwc_component_class_internal14;

  // myedd-app/modules/c/registration/registration.css
  function stylesheet12(token, useActualHostSelector, useNativeDirPseudoclass) {
    var shadowSelector = token ? "[" + token + "]" : "";
    var hostSelector = token ? "[" + token + "-host]" : "";
    var suffixToken = token ? "-" + token : "";
    return [useActualHostSelector ? ":host {" : hostSelector + " {", "--edd-primary-color: #046B99;--edd-default-font-color: #333333;--edd-primary-font-color: #FFFFFF;--edd-default-font-size: 20px;--edd-default-font-family: 'Public Sans', sans-serif;--edd-danger-color: #D24532;--edd-input-focus-color: #9746FF;--edd-secondary-button-color: #555555;--edd-understated-color: #E1F2F7;--edd-success-color: #16872E;--edd-warning-color: #FDB81E;--edd-btn-default-border-color: #555555;--edd-hover-color: #B55E00;--edd-secondary-font-family: 'Bree Serif', sans-serif;--edd-default-letter-spacing: 0.3px;--edd-default-line-height: 30px;--edd-default-line-height-mobile: 30px;}*", shadowSelector, " {font-family: var(--edd-default-font-family);font-size: var(--edd-default-font-size);color: var(--edd-default-font-color);line-height: var(--edd-default-line-height);letter-spacing: var(--edd-default-letter-spacing);}.container-fluid", shadowSelector, " {background-color: #ffffff;}.edd-form-information", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .edd-mr-bottom-header", shadowSelector, " {margin-bottom: 30px;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 45px;}.edd-mr-top-bottom", shadowSelector, " {margin-top: 30px !important;margin-bottom: 30px !important;}h1", shadowSelector, ",h2", shadowSelector, ",h3", shadowSelector, ",h4", shadowSelector, ",h5", shadowSelector, ",h6", shadowSelector, ",button", shadowSelector, ",button", shadowSelector, " label", shadowSelector, " {font-family: var(--edd-secondary-font-family);}button", shadowSelector, " label", shadowSelector, " {color: var(--edd-primary-font-color);font-weight: normal;}a", shadowSelector, " {color: var(--edd-primary-color);background-image: -webkit-linear-gradient(right, var(--edd-primary-color) 50%, transparent 50%);background-image: -moz-linear-gradient(right, var(--edd-primary-color) 50%, transparent 50%);background-image: linear-gradient(to right, var(--edd-primary-color) 50%, transparent 50%);background-repeat: repeat-x;background-size: 2px 1px;background-position: center bottom 4%;background-origin: padding-box;text-decoration: none !important;}.form-select", shadowSelector, " {background-image: url('/sfsites/c/resource/ca_icons/caret-down-solid.svg') !important;}.white-background", shadowSelector, " {background-color: #fff;}.white-text", shadowSelector, " {color: #fff;}.edd-required", shadowSelector, " {color: var(--edd-danger-color);font-weight: bold;font-size: 20px;line-height: unset;}.form-group", shadowSelector, " {margin-bottom: unset;}.left-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0 0 28px;}.center-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0 0 20px;}.edd-form", shadowSelector, " .edd-link-bottom", shadowSelector, " {padding: 0 0 35px;}.edd-body", shadowSelector, " {min-height: 600px;}.required-label", shadowSelector, " {color: var(--edd-danger-color) !important;font-weight: bold;}.slds-form-element__help", shadowSelector, ",.slds-form-element__helper", shadowSelector, " {--bs-text-opacity: 1;color: rgba(var(--bs-danger-rgb), var(--bs-text-opacity)) !important;font-family: var(--edd-default-font-family) !important;font-size: var(--edd-default-font-size) !important;}input:not([type='checkbox'], [type='radio'])", shadowSelector, ",select", shadowSelector, " {height: 60px;border-radius: 15px;border-color: #888888;border: 1px solid #888888;margin-bottom: 8px;margin-top: 8px;}.form-control:focus", shadowSelector, ",.form-select:focus", shadowSelector, " {box-shadow: unset !important;}input:focus", shadowSelector, ",.edd-input:focus", shadowSelector, " {border: 2px solid #9746FF;outline: unset !important;}.edd-btn:focus", shadowSelector, " {}.edd-password-toggle", shadowSelector, " {float: right;font-size: 20px;cursor: pointer;display: flex;align-items: center;justify-content: unset;position: relative;width: 79px;color: #006892;line-height: 18px;}.ca-gov-icon-eye", shadowSelector, ':before {content: "\\e91f";color: #006892;font-size: 30px;line-height: 45px;}.ca-gov-icon-eye-slash', shadowSelector, " {color: #006892;font-size: 30px;}.card-default", shadowSelector, " {background-color: var(--edd-default-color);}.card-understated", shadowSelector, " {background-color: var(--edd-understated-color);}.card-error", shadowSelector, " {background-color: var(--edd-danger-color);color: white !important;}.card-success", shadowSelector, " {background-color: var(--edd-success-color);color: white !important;}.card-primary", shadowSelector, " {background-color: var(--edd-primary-color);color: white !important;}.card-warning", shadowSelector, " {background-color: var(--edd-warning-color);color: #333333 !important;}.card-understated2", shadowSelector, " {background-color: var(--edd-understated-color);}.card-style", shadowSelector, " {min-height: 2.625rem;font-size: 16px;padding-top: 0.5em;}.card-body", shadowSelector, " {font-size: 16px;}.card-default-border", shadowSelector, " {border-color: var(--edd-default-color);}.card-understated-border", shadowSelector, " {border-color: var(--edd-understated-color);}.card-error-border", shadowSelector, " {border-color: var(--edd-danger-color);}.card-success-border", shadowSelector, " {border-color: var(--edd-success-color);}.card-primary-border", shadowSelector, " {border-color: #17A2B8;}.card-warning-border", shadowSelector, " {border-color: var(--edd-warning-color);}.card-understated2-border", shadowSelector, " {border-color: var(--edd-understated-color);}.padding-after-icon", shadowSelector, " {padding-right: 0.5rem;}.edd-btn", shadowSelector, " {border-radius: 15px;min-height: 60px;padding: 15px 22px;}.edd-btn", shadowSelector, ",.edd-btn-large", shadowSelector, " {width: 100%;font-size: 21px;}.btn:focus", shadowSelector, " {border: none;}.edd-btn-primary", shadowSelector, " {color: var(--edd-primary-font-color);background-color: var(--edd-primary-color);border: 1px solid var(--edd-primary-color);}.edd-btn-primary:hover", shadowSelector, " {color: #fff;background-color: #035376;border: 1px solid #035376;}.edd-btn-secondary", shadowSelector, " {color: var(--edd-secondary-button-color);background-color: whitesmoke;border: 1px solid var(--edd-secondary-button-color);}.edd-btn-secondary:hover", shadowSelector, " {color: #02374e;background-color: #fff;border: 1px solid#000;}button", shadowSelector, " .edd-icon", shadowSelector, " {color: #ffff;font-size: 30px !important;padding-right: 13px;}.valid", shadowSelector, ",.valid", shadowSelector, " i", shadowSelector, ",.valid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-success-color);}.invalid", shadowSelector, ",.invalid", shadowSelector, " i", shadowSelector, ",.invalid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-danger-color);}@media only screen and (min-width : 300px) {.left-div-form", shadowSelector, " {margin: 31px 0 50px;}.bottom-footer", shadowSelector, " {text-align: center;}}@media only screen and (max-width : 400px) {.edd-btn", shadowSelector, " label", shadowSelector, " {word-break: break-word;}}@media only screen and (min-width : 768px) {.left-div-form", shadowSelector, " {margin: 42px 0 50px;}.edd-btn", shadowSelector, " {min-width: 8.125rem;width: auto;}.edd-btn-large", shadowSelector, " {min-height: 44px;height: auto;min-width: 220px;width: auto;}.bottom-footer", shadowSelector, " {text-align: start;}.help-links", shadowSelector, " li", shadowSelector, " {padding-right: 30px;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-right: 1rem !important;margin-bottom: 0.5rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-left: 1rem !important;margin-bottom: 0.5rem !important;}}@media only screen and (min-width : 1200px) {.button-style", shadowSelector, " {width: 30%;}.left-div-form", shadowSelector, " {margin: 40px 0 50px;}.w-max-content", shadowSelector, " {width: max-content;}}@media only screen and (min-width : 1440px) {.button-style", shadowSelector, " {width: 30%;}.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 9.5em 0em !important;}.left-div-form", shadowSelector, " {margin: 40px 0 50px;}ul.navbar-nav", shadowSelector, " li", shadowSelector, " {padding: 0em 2em 0em 2em;}.nav-icon", shadowSelector, " {font-size: 32px;}}@media screen and (max-width : 1680px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 8.4em 0em !important;}}@media screen and (max-width : 1440px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 5.5em 0em !important;}}@media screen and (max-width : 1366px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 4.5em 0em !important;}}@media screen and (max-width : 1280px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 1em 0em !important;}}@media screen and (max-width : 768px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0px 28px 0px 28px !important;}.help-links", shadowSelector, " {text-align: center;}.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, "::after {content: '|';padding: 5px;color: #fff;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 35px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 25px;}}@media screen and (min-width : 769px) {.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 45px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .language-link-div.edd-mr-bottom", shadowSelector, " {margin-bottom: 26px;}}@media only screen and (width:768px) {.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, "::after {content: '';}}input", shadowSelector, "::-ms-reveal {display: none;}.message-header", shadowSelector, " {font-size: 28.8px;}.message-body", shadowSelector, " {line-height: 40px;letter-spacing: 0.3px;}.edd-input-error", shadowSelector, " {box-sizing: border-box;border: 2px solid var(--edd-danger-color) !important;}@media only screen and (width:768px) {", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 18px !important;}}", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 20px !important;--lwc-heightInput: 60px !important;--slds-c-input-radius-border: 15px !important;--slds-c-input-color-border: #888888 !important;--lwc-colorBorderError: var(--edd-danger-color) !important;}", useActualHostSelector ? ":host .selectQuestion-combo" : hostSelector + " .selectQuestion-combo", shadowSelector, " {--slds-c-input-shadow: unset !important;}.icon-bgcolor", shadowSelector, " {background-color: #daa520;}.iconspace", shadowSelector, " {padding-right: 5px;}.pt-30", shadowSelector, " {padding-top: 30px;}.ft-inherit", shadowSelector, " {font-size: inherit;line-height: inherit;letter-spacing: inherit;}h1", shadowSelector, " {font-size: 36px;line-height: 44px;letter-spacing: 0.3px;}.help-text", shadowSelector, ",.intro-text", shadowSelector, ",.help-text", shadowSelector, ">*", shadowSelector, ",.intro-text", shadowSelector, ">*", shadowSelector, " {font-size: 24px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ",.body-text", shadowSelector, ",.body-text", shadowSelector, ">*", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}button", shadowSelector, ",button", shadowSelector, " label", shadowSelector, " {font-size: 21px;line-height: 26px;letter-spacing: 0.7px;}.req-text", shadowSelector, ",.req-text", shadowSelector, " *", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}@media only screen and (max-width : 769px) {h1", shadowSelector, " {font-size: 32px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ", .help-text", shadowSelector, ", .intro-text", shadowSelector, ", .body-text", shadowSelector, ", .help-text", shadowSelector, ">*", shadowSelector, ", .intro-text", shadowSelector, ">*", shadowSelector, ", .body-text", shadowSelector, ">*", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.1px;}.edd-grp-btn-bottom", shadowSelector, " {margin-bottom: 1rem;}}.form-control-label", shadowSelector, " {line-height: 30px;}.text-danger", shadowSelector, " {color: #D24532 !important;line-height: 24px;}.skip-link", shadowSelector, " {position: absolute;top: -2px;z-index: 9999;font-size: 15px;margin-left: 10px;background: #fffbfb;border-bottom-right-radius: 5px;padding: 0 8px;left: 50% !important;transform: translate(-50%, -100%);clip: unset;border-bottom-left-radius: 5px;}.skip-link:focus", shadowSelector, " {transform: translate(-50%, 0%);}.skip-link:hover", shadowSelector, " {color: var(--edd-default-font-color);text-decoration: underline !important;}h1:focus-visible", shadowSelector, " {outline: unset;}.main-content", shadowSelector, ' {min-height: unset;}[type="checkbox"]:not(:checked)', shadowSelector, ',[type="checkbox"]:checked', shadowSelector, ' {position: absolute;left: -9999px;}[type="checkbox"]:not(:checked)', shadowSelector, "+label", shadowSelector, ',[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, ' {display: inline-block;margin-left: 0.5rem;}[type="checkbox"]:not(:checked)', shadowSelector, "+label", shadowSelector, ':before,[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, `:before {content: '';position: absolute;left: 0px;top: 7px;width: 25px;height: 25px;border: 2px solid #888888;background: #ffffff;border-radius: 2px;box-shadow: inset 0 1px 3px rgba(0, 0, 0, .1);}[type="checkbox"]:not(:checked)`, shadowSelector, "+label", shadowSelector, ':after,[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, `:after {content: '';position: absolute;top: 9px;left: 8px;font-size: 20px;line-height: 1.2;color: #0070D2;transition: all .2s;font-weight: bold;transform: rotate(45deg) !important;height: 15px;width: 9px;border-bottom: 4px solid #0070D2;border-right: 4px solid #0070D2;}[type="checkbox"]:not(:checked)`, shadowSelector, "+label", shadowSelector, ':after {opacity: 0;transform: scale(0);}[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, ':after {opacity: 1;transform: scale(1);}[type="checkbox"]:disabled:not(:checked)', shadowSelector, "+label", shadowSelector, ':before,[type="checkbox"]:disabled:checked', shadowSelector, "+label", shadowSelector, ':before {box-shadow: none;border-color: #888888;background-color: #dddddd;}[type="checkbox"]:disabled:checked', shadowSelector, "+label", shadowSelector, ':after {color: #999999;}[type="checkbox"]:disabled', shadowSelector, "+label", shadowSelector, " {color: #aaaaaa;}.noBottomMargin", shadowSelector, " {margin-bottom: 0 !important;}", useActualHostSelector ? ":host {" : hostSelector + " {", "display: grid;grid-template-rows: auto 1fr auto;grid-template-columns: 100%;min-height: 100vh;min-height: 100svh;--edd-default-font-family: 'Public Sans', sans-serif;--edd-default-font-size: 20px;--edd-default-line-height: 30px;--edd-default-letter-spacing: 0.3px;--edd-input-focus-color: #9746ff;}.button-width", shadowSelector, " {width: 100% !important;}@media only screen and (min-width : 1200px) {.button-width", shadowSelector, " {width: 30% !important;;}}.head-style", shadowSelector, " {font-size: 28.8px;}.edd-form-information", shadowSelector, " .edd-mr-bottom-header", shadowSelector, " {margin-bottom: 30px !important;}.alert-margin", shadowSelector, " {margin-top: 15px;}.edd-required", shadowSelector, " {line-height: unset;}.edd-checkbox", shadowSelector, " {position: relative;display: inline-flex;align-items: flex-start;}.edd-checkbox__input", shadowSelector, " {position: absolute;width: 25px;height: 25px;margin: 0;opacity: 0;z-index: 1;}.edd-checkbox__label", shadowSelector, " {position: relative;display: inline-block;padding-left: 2rem;line-height: 1.5;cursor: pointer;margin: 0;font-family: var(--edd-default-font-family) !important;font-size: var(--edd-default-font-size) !important;line-height: var(--edd-default-line-height) !important;letter-spacing: var(--edd-default-letter-spacing) !important;font-weight: 400 !important;color: #333333;}.edd-checkbox__label", shadowSelector, "::before {content: '';position: absolute;left: 0;top: 0.25em;width: 25px;height: 25px;border: 2px solid #888888;background: #fff;border-radius: 2px;}.edd-checkbox__input:checked", shadowSelector, " + .edd-checkbox__label", shadowSelector, "::after {content: '';position: absolute;left: 8px;top: 0.55em;width: 9px;height: 15px;border-right: 4px solid #0070d2;border-bottom: 4px solid #0070d2;transform: rotate(45deg);}.edd-checkbox__input:focus", shadowSelector, " + .edd-checkbox__label", shadowSelector, "::before,.edd-checkbox__input:focus-visible", shadowSelector, " + .edd-checkbox__label", shadowSelector, "::before {outline: 2px solid var(--edd-input-focus-color);outline-offset: 2px;box-shadow: none;}.edd-checkbox__input:not(:checked)", shadowSelector, " + .edd-checkbox__label", shadowSelector, ",.edd-checkbox__input:checked", shadowSelector, " + .edd-checkbox__label", shadowSelector, " {margin-left: 4px !important;}.edd-checkbox__input:disabled", shadowSelector, " + .edd-checkbox__label", shadowSelector, " {opacity: 0.6;cursor: not-allowed;}@media (forced-colors: active) {.edd-checkbox__input:focus", shadowSelector, " + .edd-checkbox__label", shadowSelector, "::before {border-color: Highlight;outline: 2px solid Highlight;}}"].join("");
  }
  var registration_default = [stylesheet12];

  // myedd-app/modules/c/modalPopup/modalPopup.css
  function stylesheet13(token, useActualHostSelector, useNativeDirPseudoclass) {
    var shadowSelector = token ? "[" + token + "]" : "";
    var hostSelector = token ? "[" + token + "-host]" : "";
    var suffixToken = token ? "-" + token : "";
    return ".modal-btn-row" + shadowSelector + " {display: flex;justify-content: flex-end;gap: 12px;padding: 16px 20px;}";
  }
  var modalPopup_default = [stylesheet13];

  // myedd-app/modules/c/modalPopup/modalPopup.html
  var $fragment111 = parseFragment`<div class="slds-is-absolute${0}"${2}><section${"c1"} role="dialog" tabindex="-1" aria-modal="true"${"a1:aria-labelledby"}${"a1:aria-describedby"} data-id="modalWrapper"${2}><div class="slds-modal-container-margin slds-modal__container slds-clearfix${0}"${2}><header${"c3"}${2}><button class="slds-button slds-modal__close${0}"${2}><span class="slds-assistive-text${0}"${2}>Close</span></button><h2${"a7:id"}${3}>${"t8"}</h2></header><div class="slds-modal__content slds-p-around_medium${0}"${"a9:id"} tabindex="-1"${2}><p${3}>${"t11"}</p></div><div class="slds-modal__footer modal-btn-row${0}"${2}><button class="edd-btn edd-btn-secondary${0}" tabindex="-1"${2}>${"t14"}</button><button class="edd-btn edd-btn-primary${0}" tabindex="-1"${2}>${"t16"}</button></div></div></section></div>`;
  var $fragment28 = parseFragment`<div class="slds-backdrop slds-backdrop_open${0}"${2}></div>`;
  function tmpl15($api, $cmp, $slotset, $ctx) {
    const { ncls: api_normalize_class_name, gid: api_scoped_id, b: api_bind, d: api_dynamic_text, sp: api_static_part, st: api_static_fragment } = $api;
    const { _m0, _m1, _m2 } = $ctx;
    return [api_static_fragment($fragment111, 1, [api_static_part(1, {
      className: api_normalize_class_name($cmp.wrapperStyle),
      attrs: {
        "aria-labelledby": api_scoped_id("modalHeader"),
        "aria-describedby": api_scoped_id("modalBody")
      }
    }, null), api_static_part(3, {
      className: api_normalize_class_name($cmp.headerStyle)
    }, null), api_static_part(4, {
      on: _m0 || ($ctx._m0 = {
        "click": api_bind($cmp.closeModal)
      })
    }, null), api_static_part(7, {
      attrs: {
        "id": api_scoped_id("modalHeader")
      }
    }, null), api_static_part(8, null, api_dynamic_text($cmp.label.leaving_Popup_Header)), api_static_part(9, {
      attrs: {
        "id": api_scoped_id("modalBody")
      }
    }, null), api_static_part(11, null, api_dynamic_text($cmp.content)), api_static_part(13, {
      on: _m1 || ($ctx._m1 = {
        "click": api_bind($cmp.closeModal)
      })
    }, null), api_static_part(14, null, api_dynamic_text($cmp.label.Cancel_Button)), api_static_part(15, {
      on: _m2 || ($ctx._m2 = {
        "click": api_bind($cmp.handleContinue)
      })
    }, null), api_static_part(16, null, api_dynamic_text($cmp.label.Continue_Button))]), !$cmp.shouldHideBackdrop ? api_static_fragment($fragment28, 3) : null];
  }
  var modalPopup_default2 = registerTemplate(tmpl15);
  tmpl15.stylesheets = [];
  tmpl15.stylesheetToken = "lwc-2883tn0imnt";
  if (modalPopup_default) {
    tmpl15.stylesheets.push.apply(tmpl15.stylesheets, modalPopup_default);
  }
  if (empty_scoped_default) {
    tmpl15.stylesheets.push.apply(tmpl15.stylesheets, empty_scoped_default);
  }
  freezeTemplate(tmpl15);

  // myedd-app/modules/c/modalPopup/modalPopup.js
  var ModalPopup = class extends LightningElement {
    constructor(...args) {
      super(...args);
      this.navigate = void 0;
      this.content = void 0;
      this.modalSize = "small";
      this.label = labels_default;
      this.wrapperStyle = "slds-modal slds-fade-in-open slds-modal_small";
      this.headerStyle = "slds-modal__header";
      this.shouldHideBackdrop = false;
    }
    closeModal() {
      this.dispatchEvent(new CustomEvent("closemodal"));
    }
    handleContinue() {
      if (this.navigate) window.open(this.navigate, "_blank", "noopener");
      this.closeModal();
    }
    /*LWC compiler v9.7.1*/
  };
  registerDecorators(ModalPopup, {
    publicProps: {
      navigate: {
        config: 0
      },
      content: {
        config: 0
      },
      modalSize: {
        config: 0
      }
    },
    fields: ["label", "wrapperStyle", "headerStyle", "shouldHideBackdrop"]
  });
  var __lwc_component_class_internal15 = registerComponent(ModalPopup, {
    tmpl: modalPopup_default2,
    sel: "c-modal-popup",
    apiVersion: 66
  });
  var modalPopup_default3 = __lwc_component_class_internal15;

  // myedd-app/modules/c/button/button.css
  function stylesheet14(token, useActualHostSelector, useNativeDirPseudoclass) {
    var shadowSelector = token ? "[" + token + "]" : "";
    var hostSelector = token ? "[" + token + "-host]" : "";
    var suffixToken = token ? "-" + token : "";
    return [useActualHostSelector ? ":host {" : hostSelector + " {", "--edd-primary-color: #046B99;--edd-default-font-color: #333333;--edd-primary-font-color: #FFFFFF;--edd-default-font-size: 20px;--edd-default-font-family: 'Public Sans', sans-serif;--edd-danger-color: #D24532;--edd-input-focus-color: #9746FF;--edd-secondary-button-color: #555555;--edd-understated-color: #E1F2F7;--edd-success-color: #16872E;--edd-warning-color: #FDB81E;--edd-btn-default-border-color: #555555;--edd-hover-color: #B55E00;--edd-secondary-font-family: 'Bree Serif', sans-serif;--edd-default-letter-spacing: 0.3px;--edd-default-line-height: 30px;--edd-default-line-height-mobile: 30px;}*", shadowSelector, " {font-family: var(--edd-default-font-family);font-size: var(--edd-default-font-size);color: var(--edd-default-font-color);line-height: var(--edd-default-line-height);letter-spacing: var(--edd-default-letter-spacing);}.container-fluid", shadowSelector, " {background-color: #ffffff;}.edd-form-information", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .edd-mr-bottom-header", shadowSelector, " {margin-bottom: 30px;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 45px;}.edd-mr-top-bottom", shadowSelector, " {margin-top: 30px !important;margin-bottom: 30px !important;}h1", shadowSelector, ",h2", shadowSelector, ",h3", shadowSelector, ",h4", shadowSelector, ",h5", shadowSelector, ",h6", shadowSelector, ",button", shadowSelector, ",button", shadowSelector, " label", shadowSelector, " {font-family: var(--edd-secondary-font-family);}button", shadowSelector, " label", shadowSelector, " {color: var(--edd-primary-font-color);font-weight: normal;}a", shadowSelector, " {color: var(--edd-primary-color);background-image: -webkit-linear-gradient(right, var(--edd-primary-color) 50%, transparent 50%);background-image: -moz-linear-gradient(right, var(--edd-primary-color) 50%, transparent 50%);background-image: linear-gradient(to right, var(--edd-primary-color) 50%, transparent 50%);background-repeat: repeat-x;background-size: 2px 1px;background-position: center bottom 4%;background-origin: padding-box;text-decoration: none !important;}.form-select", shadowSelector, " {background-image: url('/sfsites/c/resource/ca_icons/caret-down-solid.svg') !important;}.white-background", shadowSelector, " {background-color: #fff;}.white-text", shadowSelector, " {color: #fff;}.edd-required", shadowSelector, " {color: var(--edd-danger-color);font-weight: bold;font-size: 20px;line-height: unset;}.form-group", shadowSelector, " {margin-bottom: unset;}.left-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0 0 28px;}.center-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0 0 20px;}.edd-form", shadowSelector, " .edd-link-bottom", shadowSelector, " {padding: 0 0 35px;}.edd-body", shadowSelector, " {min-height: 600px;}.required-label", shadowSelector, " {color: var(--edd-danger-color) !important;font-weight: bold;}.slds-form-element__help", shadowSelector, ",.slds-form-element__helper", shadowSelector, " {--bs-text-opacity: 1;color: rgba(var(--bs-danger-rgb), var(--bs-text-opacity)) !important;font-family: var(--edd-default-font-family) !important;font-size: var(--edd-default-font-size) !important;}input:not([type='checkbox'], [type='radio'])", shadowSelector, ",select", shadowSelector, " {height: 60px;border-radius: 15px;border-color: #888888;border: 1px solid #888888;margin-bottom: 8px;margin-top: 8px;}.form-control:focus", shadowSelector, ",.form-select:focus", shadowSelector, " {box-shadow: unset !important;}input:focus", shadowSelector, ",.edd-input:focus", shadowSelector, " {border: 2px solid #9746FF;outline: unset !important;}.edd-btn:focus", shadowSelector, " {}.edd-password-toggle", shadowSelector, " {float: right;font-size: 20px;cursor: pointer;display: flex;align-items: center;justify-content: unset;position: relative;width: 79px;color: #006892;line-height: 18px;}.ca-gov-icon-eye", shadowSelector, ':before {content: "\\e91f";color: #006892;font-size: 30px;line-height: 45px;}.ca-gov-icon-eye-slash', shadowSelector, " {color: #006892;font-size: 30px;}.card-default", shadowSelector, " {background-color: var(--edd-default-color);}.card-understated", shadowSelector, " {background-color: var(--edd-understated-color);}.card-error", shadowSelector, " {background-color: var(--edd-danger-color);color: white !important;}.card-success", shadowSelector, " {background-color: var(--edd-success-color);color: white !important;}.card-primary", shadowSelector, " {background-color: var(--edd-primary-color);color: white !important;}.card-warning", shadowSelector, " {background-color: var(--edd-warning-color);color: #333333 !important;}.card-understated2", shadowSelector, " {background-color: var(--edd-understated-color);}.card-style", shadowSelector, " {min-height: 2.625rem;font-size: 16px;padding-top: 0.5em;}.card-body", shadowSelector, " {font-size: 16px;}.card-default-border", shadowSelector, " {border-color: var(--edd-default-color);}.card-understated-border", shadowSelector, " {border-color: var(--edd-understated-color);}.card-error-border", shadowSelector, " {border-color: var(--edd-danger-color);}.card-success-border", shadowSelector, " {border-color: var(--edd-success-color);}.card-primary-border", shadowSelector, " {border-color: #17A2B8;}.card-warning-border", shadowSelector, " {border-color: var(--edd-warning-color);}.card-understated2-border", shadowSelector, " {border-color: var(--edd-understated-color);}.padding-after-icon", shadowSelector, " {padding-right: 0.5rem;}.edd-btn", shadowSelector, " {border-radius: 15px;min-height: 60px;padding: 15px 22px;}.edd-btn", shadowSelector, ",.edd-btn-large", shadowSelector, " {width: 100%;font-size: 21px;}.btn:focus", shadowSelector, " {border: none;}.edd-btn-primary", shadowSelector, " {color: var(--edd-primary-font-color);background-color: var(--edd-primary-color);border: 1px solid var(--edd-primary-color);}.edd-btn-primary:hover", shadowSelector, " {color: #fff;background-color: #035376;border: 1px solid #035376;}.edd-btn-secondary", shadowSelector, " {color: var(--edd-secondary-button-color);background-color: whitesmoke;border: 1px solid var(--edd-secondary-button-color);}.edd-btn-secondary:hover", shadowSelector, " {color: #02374e;background-color: #fff;border: 1px solid#000;}button", shadowSelector, " .edd-icon", shadowSelector, " {color: #ffff;font-size: 30px !important;padding-right: 13px;}.valid", shadowSelector, ",.valid", shadowSelector, " i", shadowSelector, ",.valid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-success-color);}.invalid", shadowSelector, ",.invalid", shadowSelector, " i", shadowSelector, ",.invalid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-danger-color);}@media only screen and (min-width : 300px) {.left-div-form", shadowSelector, " {margin: 31px 0 50px;}.bottom-footer", shadowSelector, " {text-align: center;}}@media only screen and (max-width : 400px) {.edd-btn", shadowSelector, " label", shadowSelector, " {word-break: break-word;}}@media only screen and (min-width : 768px) {.left-div-form", shadowSelector, " {margin: 42px 0 50px;}.edd-btn", shadowSelector, " {min-width: 8.125rem;width: auto;}.edd-btn-large", shadowSelector, " {min-height: 44px;height: auto;min-width: 220px;width: auto;}.bottom-footer", shadowSelector, " {text-align: start;}.help-links", shadowSelector, " li", shadowSelector, " {padding-right: 30px;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-right: 1rem !important;margin-bottom: 0.5rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-left: 1rem !important;margin-bottom: 0.5rem !important;}}@media only screen and (min-width : 1200px) {.button-style", shadowSelector, " {width: 30%;}.left-div-form", shadowSelector, " {margin: 40px 0 50px;}.w-max-content", shadowSelector, " {width: max-content;}}@media only screen and (min-width : 1440px) {.button-style", shadowSelector, " {width: 30%;}.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 9.5em 0em !important;}.left-div-form", shadowSelector, " {margin: 40px 0 50px;}ul.navbar-nav", shadowSelector, " li", shadowSelector, " {padding: 0em 2em 0em 2em;}.nav-icon", shadowSelector, " {font-size: 32px;}}@media screen and (max-width : 1680px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 8.4em 0em !important;}}@media screen and (max-width : 1440px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 5.5em 0em !important;}}@media screen and (max-width : 1366px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 4.5em 0em !important;}}@media screen and (max-width : 1280px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 1em 0em !important;}}@media screen and (max-width : 768px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0px 28px 0px 28px !important;}.help-links", shadowSelector, " {text-align: center;}.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, "::after {content: '|';padding: 5px;color: #fff;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 35px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 25px;}}@media screen and (min-width : 769px) {.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 45px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .language-link-div.edd-mr-bottom", shadowSelector, " {margin-bottom: 26px;}}@media only screen and (width:768px) {.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, "::after {content: '';}}input", shadowSelector, "::-ms-reveal {display: none;}.message-header", shadowSelector, " {font-size: 28.8px;}.message-body", shadowSelector, " {line-height: 40px;letter-spacing: 0.3px;}.edd-input-error", shadowSelector, " {box-sizing: border-box;border: 2px solid var(--edd-danger-color) !important;}@media only screen and (width:768px) {", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 18px !important;}}", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 20px !important;--lwc-heightInput: 60px !important;--slds-c-input-radius-border: 15px !important;--slds-c-input-color-border: #888888 !important;--lwc-colorBorderError: var(--edd-danger-color) !important;}", useActualHostSelector ? ":host .selectQuestion-combo" : hostSelector + " .selectQuestion-combo", shadowSelector, " {--slds-c-input-shadow: unset !important;}.icon-bgcolor", shadowSelector, " {background-color: #daa520;}.iconspace", shadowSelector, " {padding-right: 5px;}.pt-30", shadowSelector, " {padding-top: 30px;}.ft-inherit", shadowSelector, " {font-size: inherit;line-height: inherit;letter-spacing: inherit;}h1", shadowSelector, " {font-size: 36px;line-height: 44px;letter-spacing: 0.3px;}.help-text", shadowSelector, ",.intro-text", shadowSelector, ",.help-text", shadowSelector, ">*", shadowSelector, ",.intro-text", shadowSelector, ">*", shadowSelector, " {font-size: 24px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ",.body-text", shadowSelector, ",.body-text", shadowSelector, ">*", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}button", shadowSelector, ",button", shadowSelector, " label", shadowSelector, " {font-size: 21px;line-height: 26px;letter-spacing: 0.7px;}.req-text", shadowSelector, ",.req-text", shadowSelector, " *", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}@media only screen and (max-width : 769px) {h1", shadowSelector, " {font-size: 32px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ", .help-text", shadowSelector, ", .intro-text", shadowSelector, ", .body-text", shadowSelector, ", .help-text", shadowSelector, ">*", shadowSelector, ", .intro-text", shadowSelector, ">*", shadowSelector, ", .body-text", shadowSelector, ">*", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.1px;}.edd-grp-btn-bottom", shadowSelector, " {margin-bottom: 1rem;}}.form-control-label", shadowSelector, " {line-height: 30px;}.text-danger", shadowSelector, " {color: #D24532 !important;line-height: 24px;}.skip-link", shadowSelector, " {position: absolute;top: -2px;z-index: 9999;font-size: 15px;margin-left: 10px;background: #fffbfb;border-bottom-right-radius: 5px;padding: 0 8px;left: 50% !important;transform: translate(-50%, -100%);clip: unset;border-bottom-left-radius: 5px;}.skip-link:focus", shadowSelector, " {transform: translate(-50%, 0%);}.skip-link:hover", shadowSelector, " {color: var(--edd-default-font-color);text-decoration: underline !important;}h1:focus-visible", shadowSelector, " {outline: unset;}.main-content", shadowSelector, ' {min-height: unset;}[type="checkbox"]:not(:checked)', shadowSelector, ',[type="checkbox"]:checked', shadowSelector, ' {position: absolute;left: -9999px;}[type="checkbox"]:not(:checked)', shadowSelector, "+label", shadowSelector, ',[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, ' {display: inline-block;margin-left: 0.5rem;}[type="checkbox"]:not(:checked)', shadowSelector, "+label", shadowSelector, ':before,[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, `:before {content: '';position: absolute;left: 0px;top: 7px;width: 25px;height: 25px;border: 2px solid #888888;background: #ffffff;border-radius: 2px;box-shadow: inset 0 1px 3px rgba(0, 0, 0, .1);}[type="checkbox"]:not(:checked)`, shadowSelector, "+label", shadowSelector, ':after,[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, `:after {content: '';position: absolute;top: 9px;left: 8px;font-size: 20px;line-height: 1.2;color: #0070D2;transition: all .2s;font-weight: bold;transform: rotate(45deg) !important;height: 15px;width: 9px;border-bottom: 4px solid #0070D2;border-right: 4px solid #0070D2;}[type="checkbox"]:not(:checked)`, shadowSelector, "+label", shadowSelector, ':after {opacity: 0;transform: scale(0);}[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, ':after {opacity: 1;transform: scale(1);}[type="checkbox"]:disabled:not(:checked)', shadowSelector, "+label", shadowSelector, ':before,[type="checkbox"]:disabled:checked', shadowSelector, "+label", shadowSelector, ':before {box-shadow: none;border-color: #888888;background-color: #dddddd;}[type="checkbox"]:disabled:checked', shadowSelector, "+label", shadowSelector, ':after {color: #999999;}[type="checkbox"]:disabled', shadowSelector, "+label", shadowSelector, " {color: #aaaaaa;}.noBottomMargin", shadowSelector, " {margin-bottom: 0 !important;}.button:focus", shadowSelector, " {background: red;}.edd-grp-btn-bottom1", shadowSelector, " {margin-bottom: 24px;}.edd-btn-fill", shadowSelector, " {min-height: 100%;}.inlineFlex", shadowSelector, " {display: inline-flex !important;box-sizing: border-box !important;overflow: hidden;white-space: nowrap;}"].join("");
  }
  var button_default = [stylesheet14];

  // myedd-app/modules/c/button/button.html
  var $fragment112 = parseFragment`<div class="d-flex align-items-center justify-content-center${0}"${2}><i${"c1"}${2}></i><label${3}>${"t3"}</label></div>`;
  var $fragment29 = parseFragment`<label${3}>${"t1"}</label>`;
  function tmpl16($api, $cmp, $slotset, $ctx) {
    const { ncls: api_normalize_class_name, b: api_bind, d: api_dynamic_text, sp: api_static_part, st: api_static_fragment, h: api_element } = $api;
    const { _m0 } = $ctx;
    return [api_element("button", {
      className: api_normalize_class_name($cmp.buttonClassList),
      attrs: {
        "name": $cmp.name
      },
      key: 0,
      on: _m0 || ($ctx._m0 = {
        "click": api_bind($cmp.onClickhandler)
      })
    }, [$cmp.icon ? api_static_fragment($fragment112, 2, [api_static_part(1, {
      className: api_normalize_class_name($cmp.icon)
    }, null), api_static_part(3, null, api_dynamic_text($cmp.label))]) : null, !$cmp.icon ? api_static_fragment($fragment29, 4, [api_static_part(1, null, api_dynamic_text($cmp.label))]) : null])];
  }
  var button_default2 = registerTemplate(tmpl16);
  tmpl16.stylesheets = [];
  tmpl16.stylesheetToken = "lwc-6b42rm0crq4";
  if (button_default) {
    tmpl16.stylesheets.push.apply(tmpl16.stylesheets, button_default);
  }
  if (empty_scoped_default) {
    tmpl16.stylesheets.push.apply(tmpl16.stylesheets, empty_scoped_default);
  }
  freezeTemplate(tmpl16);

  // myedd-app/modules/c/button/button.js
  var BUTTON_TYPE = {
    primary: "edd-btn-primary",
    secondary: "edd-btn-secondary"
  };
  var Button = class extends LightningElement {
    constructor(...args) {
      super(...args);
      this.type = void 0;
      this.label = void 0;
      this.name = void 0;
      this.setMarginBottom = void 0;
      this.notifyRendered = void 0;
      this._icon = void 0;
      this.buttonClassList = void 0;
    }
    get icon() {
      return this._icon;
    }
    set icon(v) {
      this._icon = v;
    }
    getButtonWidth() {
      const b2 = this.template.querySelector("button");
      return b2 ? b2.getBoundingClientRect().width : 0;
    }
    setButtonWidth(px) {
      this.template.querySelector("button").style.width = px + "px";
    }
    resetWidth() {
      this.template.querySelector("button").style.width = "";
    }
    connectedCallback() {
      if (BUTTON_TYPE[this.type] == null) return;
      this.buttonClassList = "edd-btn " + BUTTON_TYPE[this.type];
      if (this._icon) this._icon = this._icon + " padding-after-icon";
      if (this.setMarginBottom) this.buttonClassList += " edd-grp-btn-bottom  edd-grp-btn-bottom1";
      this.buttonClassList += " edd-btn-fill inlineFlex justify-content-center";
    }
    renderedCallback() {
      if (this.notifyRendered) this.notifyRendered();
    }
    onClickhandler() {
      this.dispatchEvent(new CustomEvent("buttonclick"));
    }
    /*LWC compiler v9.7.1*/
  };
  registerDecorators(Button, {
    publicProps: {
      type: {
        config: 0
      },
      label: {
        config: 0
      },
      name: {
        config: 0
      },
      setMarginBottom: {
        config: 0
      },
      notifyRendered: {
        config: 0
      },
      icon: {
        config: 3
      }
    },
    publicMethods: ["getButtonWidth", "setButtonWidth", "resetWidth"],
    fields: ["_icon", "buttonClassList"]
  });
  var __lwc_component_class_internal16 = registerComponent(Button, {
    tmpl: button_default2,
    sel: "c-button",
    apiVersion: 66
  });
  var button_default3 = __lwc_component_class_internal16;

  // myedd-app/modules/c/enhancedDropdown/enhancedDropdown.css
  function stylesheet15(token, useActualHostSelector, useNativeDirPseudoclass) {
    var shadowSelector = token ? "[" + token + "]" : "";
    var hostSelector = token ? "[" + token + "-host]" : "";
    var suffixToken = token ? "-" + token : "";
    return [useActualHostSelector ? ":host {" : hostSelector + " {", "--edd-primary-color: #046B99;--edd-default-font-color: #333333;--edd-primary-font-color: #FFFFFF;--edd-default-font-size: 20px;--edd-default-font-family: 'Public Sans', sans-serif;--edd-danger-color: #D24532;--edd-input-focus-color: #9746FF;--edd-secondary-button-color: #555555;--edd-understated-color: #E1F2F7;--edd-success-color: #16872E;--edd-warning-color: #FDB81E;--edd-btn-default-border-color: #555555;--edd-hover-color: #B55E00;--edd-secondary-font-family: 'Bree Serif', sans-serif;--edd-default-letter-spacing: 0.3px;--edd-default-line-height: 30px;--edd-default-line-height-mobile: 30px;}*", shadowSelector, " {font-family: var(--edd-default-font-family);font-size: var(--edd-default-font-size);color: var(--edd-default-font-color);line-height: var(--edd-default-line-height);letter-spacing: var(--edd-default-letter-spacing);}.container-fluid", shadowSelector, " {background-color: #ffffff;}.edd-form-information", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .edd-mr-bottom-header", shadowSelector, " {margin-bottom: 30px;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 45px;}.edd-mr-top-bottom", shadowSelector, " {margin-top: 30px !important;margin-bottom: 30px !important;}h1", shadowSelector, ",h2", shadowSelector, ",h3", shadowSelector, ",h4", shadowSelector, ",h5", shadowSelector, ",h6", shadowSelector, ",button", shadowSelector, ",button", shadowSelector, " label", shadowSelector, " {font-family: var(--edd-secondary-font-family);}button", shadowSelector, " label", shadowSelector, " {color: var(--edd-primary-font-color);font-weight: normal;}a", shadowSelector, " {color: var(--edd-primary-color);background-image: -webkit-linear-gradient(right, var(--edd-primary-color) 50%, transparent 50%);background-image: -moz-linear-gradient(right, var(--edd-primary-color) 50%, transparent 50%);background-image: linear-gradient(to right, var(--edd-primary-color) 50%, transparent 50%);background-repeat: repeat-x;background-size: 2px 1px;background-position: center bottom 4%;background-origin: padding-box;text-decoration: none !important;}.form-select", shadowSelector, " {background-image: url('/sfsites/c/resource/ca_icons/caret-down-solid.svg') !important;}.white-background", shadowSelector, " {background-color: #fff;}.white-text", shadowSelector, " {color: #fff;}.edd-required", shadowSelector, " {color: var(--edd-danger-color);font-weight: bold;font-size: 20px;line-height: unset;}.form-group", shadowSelector, " {margin-bottom: unset;}.left-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0 0 28px;}.center-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0 0 20px;}.edd-form", shadowSelector, " .edd-link-bottom", shadowSelector, " {padding: 0 0 35px;}.edd-body", shadowSelector, " {min-height: 600px;}.required-label", shadowSelector, " {color: var(--edd-danger-color) !important;font-weight: bold;}.slds-form-element__help", shadowSelector, ",.slds-form-element__helper", shadowSelector, " {--bs-text-opacity: 1;color: rgba(var(--bs-danger-rgb), var(--bs-text-opacity)) !important;font-family: var(--edd-default-font-family) !important;font-size: var(--edd-default-font-size) !important;}input:not([type='checkbox'], [type='radio'])", shadowSelector, ",select", shadowSelector, " {height: 60px;border-radius: 15px;border-color: #888888;border: 1px solid #888888;margin-bottom: 8px;margin-top: 8px;}.form-control:focus", shadowSelector, ",.form-select:focus", shadowSelector, " {box-shadow: unset !important;}input:focus", shadowSelector, ",.edd-input:focus", shadowSelector, " {border: 2px solid #9746FF;outline: unset !important;}.edd-btn:focus", shadowSelector, " {}.edd-password-toggle", shadowSelector, " {float: right;font-size: 20px;cursor: pointer;display: flex;align-items: center;justify-content: unset;position: relative;width: 79px;color: #006892;line-height: 18px;}.ca-gov-icon-eye", shadowSelector, ':before {content: "\\e91f";color: #006892;font-size: 30px;line-height: 45px;}.ca-gov-icon-eye-slash', shadowSelector, " {color: #006892;font-size: 30px;}.card-default", shadowSelector, " {background-color: var(--edd-default-color);}.card-understated", shadowSelector, " {background-color: var(--edd-understated-color);}.card-error", shadowSelector, " {background-color: var(--edd-danger-color);color: white !important;}.card-success", shadowSelector, " {background-color: var(--edd-success-color);color: white !important;}.card-primary", shadowSelector, " {background-color: var(--edd-primary-color);color: white !important;}.card-warning", shadowSelector, " {background-color: var(--edd-warning-color);color: #333333 !important;}.card-understated2", shadowSelector, " {background-color: var(--edd-understated-color);}.card-style", shadowSelector, " {min-height: 2.625rem;font-size: 16px;padding-top: 0.5em;}.card-body", shadowSelector, " {font-size: 16px;}.card-default-border", shadowSelector, " {border-color: var(--edd-default-color);}.card-understated-border", shadowSelector, " {border-color: var(--edd-understated-color);}.card-error-border", shadowSelector, " {border-color: var(--edd-danger-color);}.card-success-border", shadowSelector, " {border-color: var(--edd-success-color);}.card-primary-border", shadowSelector, " {border-color: #17A2B8;}.card-warning-border", shadowSelector, " {border-color: var(--edd-warning-color);}.card-understated2-border", shadowSelector, " {border-color: var(--edd-understated-color);}.padding-after-icon", shadowSelector, " {padding-right: 0.5rem;}.edd-btn", shadowSelector, " {border-radius: 15px;min-height: 60px;padding: 15px 22px;}.edd-btn", shadowSelector, ",.edd-btn-large", shadowSelector, " {width: 100%;font-size: 21px;}.btn:focus", shadowSelector, " {border: none;}.edd-btn-primary", shadowSelector, " {color: var(--edd-primary-font-color);background-color: var(--edd-primary-color);border: 1px solid var(--edd-primary-color);}.edd-btn-primary:hover", shadowSelector, " {color: #fff;background-color: #035376;border: 1px solid #035376;}.edd-btn-secondary", shadowSelector, " {color: var(--edd-secondary-button-color);background-color: whitesmoke;border: 1px solid var(--edd-secondary-button-color);}.edd-btn-secondary:hover", shadowSelector, " {color: #02374e;background-color: #fff;border: 1px solid#000;}button", shadowSelector, " .edd-icon", shadowSelector, " {color: #ffff;font-size: 30px !important;padding-right: 13px;}.valid", shadowSelector, ",.valid", shadowSelector, " i", shadowSelector, ",.valid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-success-color);}.invalid", shadowSelector, ",.invalid", shadowSelector, " i", shadowSelector, ",.invalid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-danger-color);}@media only screen and (min-width : 300px) {.left-div-form", shadowSelector, " {margin: 31px 0 50px;}.bottom-footer", shadowSelector, " {text-align: center;}}@media only screen and (max-width : 400px) {.edd-btn", shadowSelector, " label", shadowSelector, " {word-break: break-word;}}@media only screen and (min-width : 768px) {.left-div-form", shadowSelector, " {margin: 42px 0 50px;}.edd-btn", shadowSelector, " {min-width: 8.125rem;width: auto;}.edd-btn-large", shadowSelector, " {min-height: 44px;height: auto;min-width: 220px;width: auto;}.bottom-footer", shadowSelector, " {text-align: start;}.help-links", shadowSelector, " li", shadowSelector, " {padding-right: 30px;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-right: 1rem !important;margin-bottom: 0.5rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-left: 1rem !important;margin-bottom: 0.5rem !important;}}@media only screen and (min-width : 1200px) {.button-style", shadowSelector, " {width: 30%;}.left-div-form", shadowSelector, " {margin: 40px 0 50px;}.w-max-content", shadowSelector, " {width: max-content;}}@media only screen and (min-width : 1440px) {.button-style", shadowSelector, " {width: 30%;}.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 9.5em 0em !important;}.left-div-form", shadowSelector, " {margin: 40px 0 50px;}ul.navbar-nav", shadowSelector, " li", shadowSelector, " {padding: 0em 2em 0em 2em;}.nav-icon", shadowSelector, " {font-size: 32px;}}@media screen and (max-width : 1680px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 8.4em 0em !important;}}@media screen and (max-width : 1440px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 5.5em 0em !important;}}@media screen and (max-width : 1366px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 4.5em 0em !important;}}@media screen and (max-width : 1280px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 1em 0em !important;}}@media screen and (max-width : 768px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0px 28px 0px 28px !important;}.help-links", shadowSelector, " {text-align: center;}.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, "::after {content: '|';padding: 5px;color: #fff;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 35px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 25px;}}@media screen and (min-width : 769px) {.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 45px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .language-link-div.edd-mr-bottom", shadowSelector, " {margin-bottom: 26px;}}@media only screen and (width:768px) {.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, "::after {content: '';}}input", shadowSelector, "::-ms-reveal {display: none;}.message-header", shadowSelector, " {font-size: 28.8px;}.message-body", shadowSelector, " {line-height: 40px;letter-spacing: 0.3px;}.edd-input-error", shadowSelector, " {box-sizing: border-box;border: 2px solid var(--edd-danger-color) !important;}@media only screen and (width:768px) {", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 18px !important;}}", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 20px !important;--lwc-heightInput: 60px !important;--slds-c-input-radius-border: 15px !important;--slds-c-input-color-border: #888888 !important;--lwc-colorBorderError: var(--edd-danger-color) !important;}", useActualHostSelector ? ":host .selectQuestion-combo" : hostSelector + " .selectQuestion-combo", shadowSelector, " {--slds-c-input-shadow: unset !important;}.icon-bgcolor", shadowSelector, " {background-color: #daa520;}.iconspace", shadowSelector, " {padding-right: 5px;}.pt-30", shadowSelector, " {padding-top: 30px;}.ft-inherit", shadowSelector, " {font-size: inherit;line-height: inherit;letter-spacing: inherit;}h1", shadowSelector, " {font-size: 36px;line-height: 44px;letter-spacing: 0.3px;}.help-text", shadowSelector, ",.intro-text", shadowSelector, ",.help-text", shadowSelector, ">*", shadowSelector, ",.intro-text", shadowSelector, ">*", shadowSelector, " {font-size: 24px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ",.body-text", shadowSelector, ",.body-text", shadowSelector, ">*", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}button", shadowSelector, ",button", shadowSelector, " label", shadowSelector, " {font-size: 21px;line-height: 26px;letter-spacing: 0.7px;}.req-text", shadowSelector, ",.req-text", shadowSelector, " *", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}@media only screen and (max-width : 769px) {h1", shadowSelector, " {font-size: 32px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ", .help-text", shadowSelector, ", .intro-text", shadowSelector, ", .body-text", shadowSelector, ", .help-text", shadowSelector, ">*", shadowSelector, ", .intro-text", shadowSelector, ">*", shadowSelector, ", .body-text", shadowSelector, ">*", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.1px;}.edd-grp-btn-bottom", shadowSelector, " {margin-bottom: 1rem;}}.form-control-label", shadowSelector, " {line-height: 30px;}.text-danger", shadowSelector, " {color: #D24532 !important;line-height: 24px;}.skip-link", shadowSelector, " {position: absolute;top: -2px;z-index: 9999;font-size: 15px;margin-left: 10px;background: #fffbfb;border-bottom-right-radius: 5px;padding: 0 8px;left: 50% !important;transform: translate(-50%, -100%);clip: unset;border-bottom-left-radius: 5px;}.skip-link:focus", shadowSelector, " {transform: translate(-50%, 0%);}.skip-link:hover", shadowSelector, " {color: var(--edd-default-font-color);text-decoration: underline !important;}h1:focus-visible", shadowSelector, " {outline: unset;}.main-content", shadowSelector, ' {min-height: unset;}[type="checkbox"]:not(:checked)', shadowSelector, ',[type="checkbox"]:checked', shadowSelector, ' {position: absolute;left: -9999px;}[type="checkbox"]:not(:checked)', shadowSelector, "+label", shadowSelector, ',[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, ' {display: inline-block;margin-left: 0.5rem;}[type="checkbox"]:not(:checked)', shadowSelector, "+label", shadowSelector, ':before,[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, `:before {content: '';position: absolute;left: 0px;top: 7px;width: 25px;height: 25px;border: 2px solid #888888;background: #ffffff;border-radius: 2px;box-shadow: inset 0 1px 3px rgba(0, 0, 0, .1);}[type="checkbox"]:not(:checked)`, shadowSelector, "+label", shadowSelector, ':after,[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, `:after {content: '';position: absolute;top: 9px;left: 8px;font-size: 20px;line-height: 1.2;color: #0070D2;transition: all .2s;font-weight: bold;transform: rotate(45deg) !important;height: 15px;width: 9px;border-bottom: 4px solid #0070D2;border-right: 4px solid #0070D2;}[type="checkbox"]:not(:checked)`, shadowSelector, "+label", shadowSelector, ':after {opacity: 0;transform: scale(0);}[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, ':after {opacity: 1;transform: scale(1);}[type="checkbox"]:disabled:not(:checked)', shadowSelector, "+label", shadowSelector, ':before,[type="checkbox"]:disabled:checked', shadowSelector, "+label", shadowSelector, ':before {box-shadow: none;border-color: #888888;background-color: #dddddd;}[type="checkbox"]:disabled:checked', shadowSelector, "+label", shadowSelector, ':after {color: #999999;}[type="checkbox"]:disabled', shadowSelector, "+label", shadowSelector, " {color: #aaaaaa;}.noBottomMargin", shadowSelector, " {margin-bottom: 0 !important;}", useActualHostSelector ? ":host {" : hostSelector + " {", "display: block;position: relative;}.button-width", shadowSelector, " {width: 100% !important;}.bold-weight-text", shadowSelector, " {font-weight: bold;}.vertical-align-text", shadowSelector, " {vertical-align: text-top !important;}.display-inline-block-text", shadowSelector, " {display: inline-block !important;}@media only screen and (min-width : 1200px) {.button-width", shadowSelector, " {width: 30% !important;}}.absolute-full", shadowSelector, " {position: absolute;width: 100%;}", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 1rem !important;height: 60px;}", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " .slds-form-element__help", shadowSelector, " {padding-left: 1.1875rem !important;}.error-icon-position-margin", shadowSelector, " {position: absolute;margin-top: 66px;}.help-text", shadowSelector, ",.intro-text", shadowSelector, ",.help-text", shadowSelector, ">*", shadowSelector, ",.intro-text", shadowSelector, ">*", shadowSelector, " {font-size: 24px;line-height: 40px;letter-spacing: 0.3px;}.slds-custom_label", shadowSelector, " {font-family: var(--edd-default-font-family) !important;font-size: var(--edd-default-font-size) !important;color: var(--edd-default-font-color) !important;}.slds-radio", shadowSelector, " [type=radio]:checked", shadowSelector, "+.slds-radio_faux", shadowSelector, ",.slds-radio", shadowSelector, " [type=radio]:checked", shadowSelector, "+.slds-radio--faux", shadowSelector, ",.slds-radio", shadowSelector, " [type=radio]:checked", shadowSelector, "~.slds-radio_faux", shadowSelector, ",.slds-radio", shadowSelector, " [type=radio]:checked", shadowSelector, "~.slds-radio--faux", shadowSelector, ",.slds-radio", shadowSelector, " [type=radio]:checked", shadowSelector, "+.slds-radio__label", shadowSelector, " .slds-radio_faux", shadowSelector, ",.slds-radio", shadowSelector, " [type=radio]:checked", shadowSelector, "+.slds-radio__label", shadowSelector, " .slds-radio--faux", shadowSelector, " {border-color: #0176d3;background: none;}.slds-radio", shadowSelector, " [type=radio]:checked", shadowSelector, "+.slds-radio_faux", shadowSelector, ":after,.slds-radio", shadowSelector, " [type=radio]:checked", shadowSelector, "+.slds-radio--faux", shadowSelector, ":after,.slds-radio", shadowSelector, " [type=radio]:checked", shadowSelector, "~.slds-radio_faux", shadowSelector, ":after,.slds-radio", shadowSelector, " [type=radio]:checked", shadowSelector, "~.slds-radio--faux", shadowSelector, ":after,.slds-radio", shadowSelector, " [type=radio]:checked", shadowSelector, "+.slds-radio__label", shadowSelector, " .slds-radio_faux", shadowSelector, ":after,.slds-radio", shadowSelector, " [type=radio]:checked", shadowSelector, "+.slds-radio__label", shadowSelector, " .slds-radio--faux", shadowSelector, ":after {border-color: #0176d3;background: none;background-color: #0176d3;text-shadow: none;box-shadow: none;}.slds-radio", shadowSelector, " [type=radio]:focus", shadowSelector, "+.slds-radio_faux", shadowSelector, ",.slds-radio", shadowSelector, " [type=radio]:focus", shadowSelector, "+.slds-radio--faux", shadowSelector, ",.slds-radio", shadowSelector, " [type=radio]:focus", shadowSelector, "~.slds-radio_faux", shadowSelector, ",.slds-radio", shadowSelector, " [type=radio]:focus", shadowSelector, "~.slds-radio--faux", shadowSelector, ",.slds-radio", shadowSelector, " [type=radio]:focus", shadowSelector, "+.slds-radio__label", shadowSelector, " .slds-radio_faux", shadowSelector, ",.slds-radio", shadowSelector, " [type=radio]:focus", shadowSelector, "+.slds-radio__label", shadowSelector, " .slds-radio--faux", shadowSelector, " {border-color: #0176d3;text-shadow: none;box-shadow: none;}.slds-radio_faux", shadowSelector, " {text-shadow: none;box-shadow: none;}.edd-form-information", shadowSelector, " .edd-mr-bottom-header", shadowSelector, " {margin-bottom: 35px;}.custom-radio_border", shadowSelector, " {background: #FFFFFF !important;border-radius: 16px !important;height: 25px;width: 25px;margin-top: 5px;border-color: #999999;}.custom-radio_border", shadowSelector, "::after {height: 15px !important;width: 15px !important;transform: translate3d(-6%, -6%, 0) !important;top: 5px !important;left: 5px !important;}.form-control-label", shadowSelector, " {padding-bottom: 10px;}.body-text", shadowSelector, " {padding-bottom: 16px;}.slds-radio:last-child", shadowSelector, " {margin-bottom: 16.5px;}@media only screen and (max-width : 768px) {.slds-radio:last-child", shadowSelector, " {margin-bottom: 20px;}}.edd-mr-bottom3", shadowSelector, " {margin-bottom: 16.3px;}.separator-line", shadowSelector, " {border-top: 1px solid #d8dde6;margin: 0 12px;}.combobox-class", shadowSelector, " {position: relative;}.dropdown-class", shadowSelector, " {max-height: 200px;overflow-y: auto;z-index: 1000;position: absolute;top: 100%;left: 0;background: white;border: 1px solid #d8dde6;z-index: 1000;width: 100%;box-shadow: 0 2px 4px rgba(0,0,0,0.1)}ul", shadowSelector, " {padding-left: 0px;}.list", shadowSelector, " {padding-left: 1.5rem;}.display-list", shadowSelector, " {display: list-item;}.list-label", shadowSelector, " {padding-top: 1rem;}h4", shadowSelector, " {font-weight: bolder;}.slds-dropdown:focus", shadowSelector, " {outline: none;}hr", shadowSelector, " {margin: 0%;}.Listbox-header", shadowSelector, " {margin-top: 10px;margin-bottom: 0px;}.radioLabelDisplayBlock", shadowSelector, " {display: block !important;}.edd-mr-bottom", shadowSelector, " {margin-bottom: 20px;}.listboxoption-state", shadowSelector, " {min-height: 64px;padding: 8px 18px;}.icon-style", shadowSelector, " {--slds-c-icon-color-foreground-default: black;fill: black;height: 18px;width: 18px;position: relative;left: -8px;top: -8px;}.groupname-style", shadowSelector, " {font-weight: bold;}div.slds-listbox__option_plain.slds-has-focus:hover", shadowSelector, " span.slds-truncate", shadowSelector, " {}span.slds-media__figure.slds-listbox__option-icon", shadowSelector, " {display: none !important;}div.slds-listbox__option_plain.slds-has-focus", shadowSelector, " span.slds-truncate", shadowSelector, " {color: white !important;}.slds-listbox_vertical", shadowSelector, " .listboxoption-state.slds-has-focus1", shadowSelector, " {background-color: #e1f2f7 !important;color: #333333 !important;}.selected-option-color", shadowSelector, " {background-color: #f0f0f4;}.listboxoption-state", shadowSelector, " {min-height: 50px;padding: 8px 18px;display: flex;align-items: center;}.selected-display-wrapper", shadowSelector, " {display: flex;align-items: center;height: 100%;width: 100%;}.option-row", shadowSelector, " {display: grid;grid-template-columns: 2.5rem 1rem auto;white-space: normal;width: 100%;}.option-row", shadowSelector, " .state-code", shadowSelector, ",.option-row", shadowSelector, " .separator", shadowSelector, ",.option-row", shadowSelector, " .state-label", shadowSelector, " {line-height: var(--edd-default-line-height);}.option-row", shadowSelector, " .state-code", shadowSelector, ",.option-row", shadowSelector, " .separator", shadowSelector, " {}.option-row", shadowSelector, " .state-label", shadowSelector, " {padding-left: 0.5rem;text-align: left;font-weight: normal;}.selected-display-wrapper", shadowSelector, " .state-label", shadowSelector, " {overflow: hidden;text-overflow: ellipsis;white-space: nowrap;}.option-row-country", shadowSelector, " {display: grid;grid-template-columns: auto;white-space: normal;width: 100%;}.option-row-country", shadowSelector, " .country-label", shadowSelector, " {line-height: var(--edd-default-line-height);text-align: left;font-weight: normal;word-break: break-word;white-space: normal;}.slds-dropdown", shadowSelector, " ul.slds-listbox", shadowSelector, " {max-height: 350px;overflow-y: auto;overflow-x: hidden;list-style: none;padding: 0;margin: 0;box-sizing: border-box;}.slds-dropdown", shadowSelector, " {margin: 0 !important;padding: 0 !important;}.dropcountry", shadowSelector, ",.drop", shadowSelector, " {position: relative;}.top-spacer", shadowSelector, " {height: 13px;background: white;pointer-events: none;}.slds-combobox_container", shadowSelector, ",.slds-form-element__control", shadowSelector, " {overflow: visible !important;}.slds-combobox.slds-is-open", shadowSelector, " {position: relative;z-index: 1000;}.dropcountry", shadowSelector, " .slds-combobox__form-element", shadowSelector, ",.drop", shadowSelector, " .slds-combobox__form-element", shadowSelector, " {position: relative;z-index: 3;}.dropcountry", shadowSelector, " .slds-input_faux", shadowSelector, ",.drop", shadowSelector, " .slds-input_faux", shadowSelector, " {border: 2px solid #9746FF;border-radius: 15px;height: 60px;padding-left: 17px;background: #fff;position: relative;z-index: auto;}.dropdown-custom", shadowSelector, " {position: absolute;top: 100%;left: 0;width: 100%;border: 1px solid #888888;border-top: none;border-radius: 0 0 15px 15px;background: #fff;box-shadow: 0px 2px 3px 0px rgba(0,0,0,0.5);z-index: 2;overflow: hidden;max-height: none;}.dropdown-custom", shadowSelector, " ul.slds-listbox", shadowSelector, " {max-height: 350px;overflow-y: auto;overflow-x: hidden;margin: 0;padding: 0;margin-bottom: 6px;margin-top: 2px;}.slds-combobox.drop.slds-is-open", shadowSelector, " .dropdown-custom", shadowSelector, ",.slds-combobox.dropcountry.slds-is-open", shadowSelector, " .dropdown-custom", shadowSelector, " {top: calc(100% - 15px);z-index: 2;left: 0 !important;right: auto !important;transform: none !important;}.dropcountry", shadowSelector, " .slds-input__icon_right", shadowSelector, ",.drop", shadowSelector, " .slds-input__icon_right", shadowSelector, " {z-index: 4;}.hr-separator", shadowSelector, " {border-top: 0px;background-color: #888888;}"].join("");
  }
  var enhancedDropdown_default = [stylesheet15];

  // myedd-app/modules/c/enhancedDropdown/enhancedDropdown.html
  var $fragment113 = parseFragment`<div aria-live="assertive" role="status" class="slds-assistive-text${0}" data-id="srAnnouncer"${2}></div>`;
  var $fragment210 = parseFragment`<label${"a0:id"} class="form-control-label pb-2${0}"${2}><span class="required-label${0}"${2}>*</span>${"t3"}</label>`;
  var $fragment36 = parseFragment`<div${3}><p class="body-text edd-mr-bottom${0}"${2}>${"t2"}</p></div>`;
  var $fragment44 = parseFragment`<div class="slds-input_faux slds-combobox__input${0}" role="combobox" tabindex="0"${"a0:aria-labelledby"}${"a0:id"}${"a0:aria-controls"} aria-haspopup="listbox"${"a0:aria-expanded"}${"a0:aria-invalid"}${"a0:aria-describedby"}${"a0:aria-activedescendant"}${2}><span class="slds-truncate${0}"${2}>${"t2"}</span></div>`;
  var $fragment54 = parseFragment`<div class="top-spacer${0}"${2}></div>`;
  var $fragment64 = parseFragment`<li class="slds-listbox__item${0}" role="presentation"${"a0:data-value"}${"a0:data-label"} data-option="drop" tabindex="-1"${2}><div class="listboxoption-state focusn${0}"${"a1:id"} role="option"${"a1:aria-selected"}${2}><span class="option-row-country${0}"${2}><span class="country-label${0}"${2}>${"t4"}</span></span></div></li>`;
  var $fragment73 = parseFragment`<p${"a0:id"} class="edd-alert-text text-danger d-flex pt-2${0}"${2}><span class="ca-gov-icon-warning-circle edd-required pe-2${0}"${2}></span>${"t2"}</p>`;
  var stc013 = {
    classMap: {
      "form-group": true
    },
    key: 2
  };
  var stc110 = {
    classMap: {
      "slds-form-element": true
    },
    key: 7
  };
  var stc26 = {
    classMap: {
      "slds-form-element__control": true
    },
    key: 8
  };
  var stc36 = {
    classMap: {
      "slds-combobox_container": true
    },
    key: 9
  };
  var stc46 = {
    "slds-combobox": true,
    "slds-dropdown-trigger": true,
    "slds-dropdown-trigger_click": true,
    "input-width": true,
    "drop": true
  };
  var stc55 = {
    classMap: {
      "slds-combobox__form-element": true,
      "slds-input-has-icon": true,
      "slds-input-has-icon_right": true
    },
    attrs: {
      "role": "none"
    },
    key: 11
  };
  var stc64 = {
    classMap: {
      "slds-icon_container": true,
      "slds-icon-utility-down": true,
      "slds-input__icon": true,
      "slds-input__icon_right": true,
      "icon-container": true
    },
    key: 14
  };
  var stc73 = {
    classMap: {
      "slds-icon": true,
      "slds-icon_x-small": true,
      "slds-icon-text-default": true,
      "icon-style": true
    },
    props: {
      "iconName": "utility:down",
      "size": "x-small",
      "ariaHidden": "true"
    },
    key: 15
  };
  var stc83 = {
    "slds-dropdown": true,
    "slds-dropdown_fluid": true,
    "slds-dropdown_length-7": true,
    "dropdown-custom": true
  };
  var stc93 = {
    classMap: {
      "slds-listbox": true,
      "slds-listbox_vertical": true
    },
    key: 19
  };
  function tmpl17($api, $cmp, $slotset, $ctx) {
    const { st: api_static_fragment, gid: api_scoped_id, d: api_dynamic_text, sp: api_static_part, b: api_bind, c: api_custom_element, h: api_element, k: api_key, i: api_iterator } = $api;
    const { _m0, _m1, _m2 } = $ctx;
    return [api_static_fragment($fragment113, 1), api_element("div", stc013, [api_static_fragment($fragment210, 4, [api_static_part(0, {
      attrs: {
        "id": api_scoped_id($cmp.labelId)
      }
    }, null), api_static_part(3, null, api_dynamic_text($cmp.fieldName))]), $cmp.showFieldInstFlag ? api_static_fragment($fragment36, 6, [api_static_part(2, null, api_dynamic_text($cmp.instructionText))]) : null, api_element("div", stc110, [api_element("div", stc26, [api_element("div", stc36, [api_element("div", {
      classMap: stc46,
      attrs: {
        "id": api_scoped_id("dropbox1")
      },
      key: 10,
      on: _m0 || ($ctx._m0 = {
        "click": api_bind($cmp.toggleVisibility),
        "keydown": api_bind($cmp.handleKeyDown)
      })
    }, [api_element("div", stc55, [api_static_fragment($fragment44, 13, [api_static_part(0, {
      attrs: {
        "aria-labelledby": api_scoped_id($cmp.labelId),
        "id": api_scoped_id($cmp.comboId),
        "aria-controls": api_scoped_id($cmp.listboxId),
        "aria-expanded": $cmp.expanded,
        "aria-invalid": $cmp.invalid,
        "aria-describedby": api_scoped_id($cmp.computedDescribedBy),
        "aria-activedescendant": api_scoped_id($cmp.computedActiveDescendant)
      }
    }, null), api_static_part(2, null, api_dynamic_text($cmp.selectedLabel))]), api_element("span", stc64, [api_custom_element("lightning-icon", icon_default3, stc73)])]), api_element("div", {
      classMap: stc83,
      attrs: {
        "id": api_scoped_id($cmp.listboxId),
        "role": "listbox"
      },
      key: 16
    }, [api_static_fragment($fragment54, 18), api_element("ul", stc93, api_iterator($cmp.options, function(o) {
      return api_static_fragment($fragment64, api_key(21, o.value), [api_static_part(0, {
        on: _m2 || ($ctx._m2 = {
          "mousedown": api_bind($cmp.preventOptionMouseDown),
          "click": api_bind($cmp.handleOptionClick),
          "keypress": api_bind($cmp.handleOptionClick)
        }),
        attrs: {
          "data-value": o.value,
          "data-label": o.label
        }
      }, null), api_static_part(1, {
        attrs: {
          "id": api_scoped_id(o.domId),
          "aria-selected": o.isSelected
        }
      }, null), api_static_part(4, null, api_dynamic_text(o.label))]);
    }))])])])])]), $cmp.errorMsgFlag ? api_static_fragment($fragment73, 23, [api_static_part(0, {
      attrs: {
        "id": api_scoped_id($cmp.errorId)
      }
    }, null), api_static_part(2, null, api_dynamic_text($cmp.errorMsg))]) : null])];
  }
  var enhancedDropdown_default2 = registerTemplate(tmpl17);
  tmpl17.stylesheets = [];
  tmpl17.stylesheetToken = "lwc-29rc4skb4fg";
  if (enhancedDropdown_default) {
    tmpl17.stylesheets.push.apply(tmpl17.stylesheets, enhancedDropdown_default);
  }
  if (empty_scoped_default) {
    tmpl17.stylesheets.push.apply(tmpl17.stylesheets, empty_scoped_default);
  }
  freezeTemplate(tmpl17);

  // myedd-app/modules/c/enhancedDropdown/enhancedDropdown.js
  var truthy = (v) => v === true || v === "true";
  var ITEMS = '.slds-listbox__item[data-option="drop"]';
  var EnhancedDropdown = class extends LightningElement {
    constructor(...args) {
      super(...args);
      this._showSeparator = false;
      this._showFieldInstFlag = false;
      this._separatorIndex = 0;
      this._selectedLabel = "Select a Month";
      this._selectedValue = void 0;
      this._fieldName = "Country";
      this._fieldInstruction = void 0;
      this._errorMsgFlag = false;
      this._errorMsg = void 0;
      this._uid = Math.random().toString(36).slice(2);
      this._rawOptions = void 0;
      this._options = [];
      this.hasError = false;
      this.activeDescendantId = void 0;
      this.isDropdownOpen = false;
      this.lastFocusedIndex = void 0;
      this.hoverWired = /* @__PURE__ */ new WeakSet();
      this.handleDocumentClick = () => {
        const drop = this.template.querySelector(".drop");
        if (drop !== null) {
          drop.classList.remove("slds-is-open");
          this.isDropdownOpen = false;
        }
        const at = this.items().findIndex((el) => el.getAttribute("data-value") === this.selectedValue);
        this.lastFocusedIndex = at !== -1 ? at : 0;
        this.activeDescendantId = this._options[this.lastFocusedIndex]?.domId || null;
      };
      this.runOnce = true;
      this.retryAttempts = 0;
    }
    setErrorState(on) {
      this.hasError = !!on;
      const box = this.template.querySelector(".slds-input_faux");
      if (box) box.classList.toggle("edd-input-error", this.hasError);
    }
    clearError() {
      this.setErrorState(false);
    }
    focusCombobox() {
      const box = this.template.querySelector('[role="combobox"]') || this.template.querySelector(".slds-combobox__input");
      if (box) box.focus({
        preventScroll: false
      });
    }
    /** Say a message to screen readers through the hidden live region. */
    readError(message) {
      const live = this.template.querySelector('[data-id="srAnnouncer"]');
      if (!live) return;
      setTimeout(() => {
        setTimeout(() => {
          live.textContent = "";
          setTimeout(() => {
            live.textContent = `${message}`;
          }, 150);
        }, 50);
      }, 600);
    }
    get selectedValue() {
      return this._selectedValue;
    }
    set selectedValue(v) {
      this._selectedValue = v;
      if (Array.isArray(this._rawOptions)) this._options = this.build(this._rawOptions);
    }
    get selectedLabel() {
      return this._selectedLabel;
    }
    set selectedLabel(v) {
      this._selectedLabel = v;
    }
    get fieldName() {
      return this._fieldName;
    }
    set fieldName(v) {
      this._fieldName = v;
    }
    get showSeparator() {
      return this._showSeparator;
    }
    set showSeparator(v) {
      this._showSeparator = truthy(v);
    }
    get showFieldInstFlag() {
      return this._showFieldInstFlag;
    }
    set showFieldInstFlag(v) {
      this._showFieldInstFlag = truthy(v);
    }
    get fieldInstruction() {
      return this._fieldInstruction;
    }
    set fieldInstruction(v) {
      this._fieldInstruction = v;
    }
    get separatorIndex() {
      return this._separatorIndex;
    }
    set separatorIndex(v) {
      this._separatorIndex = Number(v) || 0;
    }
    get options() {
      return this._options;
    }
    set options(list) {
      if (Array.isArray(list)) {
        this._rawOptions = list;
        this._options = this.build(list);
      } else this._options = [];
    }
    get errorMsg() {
      return this._errorMsg;
    }
    set errorMsg(v) {
      this._errorMsg = v;
    }
    get errorMsgFlag() {
      return this._errorMsgFlag;
    }
    set errorMsgFlag(v) {
      this._errorMsgFlag = truthy(v);
    }
    get labelId() {
      return `edd-label-${this._uid}`;
    }
    get comboId() {
      return `edd-combo-${this._uid}`;
    }
    get listboxId() {
      return `edd-listbox-${this._uid}`;
    }
    get errorId() {
      return `edd-error-${this._uid}`;
    }
    get computedActiveDescendant() {
      return this.activeDescendantId || null;
    }
    get computedDescribedBy() {
      return this.errorMsgFlag ? this.errorId : null;
    }
    get instructionText() {
      return (this.fieldInstruction || "") + " ";
    }
    get expanded() {
      return this.isDropdownOpen ? "true" : "false";
    }
    get invalid() {
      return this.hasError ? "true" : "false";
    }
    connectedCallback() {
      document.addEventListener("click", this.handleDocumentClick);
    }
    disconnectedCallback() {
      document.removeEventListener("click", this.handleDocumentClick);
    }
    renderedCallback() {
      this.attachHoverListeners();
      if (this.runOnce) {
        this.runOnce = false;
        this.loadStyleScripts();
      }
    }
    // The site's own rules for the combobox and for Lightning inputs arrive after
    // the first render, so they follow every component stylesheet in the head.
    loadStyleScripts() {
      Promise.all([loadStyle(this, resourceUrl.dropdown_ovrrides), loadStyle(this, resourceUrl.custom_lightning_input_css)]).catch(() => this.retryLoadResource());
    }
    retryLoadResource() {
      if (this.retryAttempts >= 5) return;
      this.retryAttempts++;
      setTimeout(() => this.loadStyleScripts(), 500 * this.retryAttempts);
    }
    items() {
      return Array.from(this.template.querySelectorAll(ITEMS));
    }
    build(list) {
      return list.map((o, i2) => ({
        label: o.label,
        value: o.value,
        domId: `edd-opt-${this._uid}-${o.value}`,
        isSelected: o.value === this.selectedValue ? "true" : "false",
        showSeparator: this.showSeparator ? this.separatorIndex === i2 : this.showSeparator
      }));
    }
    attachHoverListeners() {
      const items = this.items();
      items.forEach((item, i2) => {
        const row = item.querySelector(".focusn");
        if (this.hoverWired.has(row)) return;
        this.hoverWired.add(row);
        row.addEventListener("mousemove", () => {
          this.clearFocusStyles(items);
          row.classList.add("slds-has-focus1");
          this.lastFocusedIndex = i2;
        });
        row.addEventListener("mouseleave", () => row.classList.remove("slds-has-focus1"));
      });
    }
    clearFocusStyles(items) {
      items.forEach((item) => item.querySelector(".focusn").classList.remove("slds-has-focus1"));
    }
    /** Give one row a class and take it from the others. */
    paint(cls, index) {
      this.items().forEach((item, i2) => {
        const row = item.querySelector(".focusn");
        if (!row) return;
        if (i2 === index) {
          row.classList.add(cls);
          row.scrollIntoView({
            block: "nearest"
          });
        } else row.classList.remove(cls);
      });
    }
    syncActive() {
      this.activeDescendantId = this._options[this.lastFocusedIndex]?.domId || null;
    }
    toggleVisibility(e) {
      this.template.querySelector(".drop").classList.add("slds-is-open");
      this.isDropdownOpen = true;
      e.stopPropagation();
      const at = this.items().findIndex((el) => el.getAttribute("data-value") === this.selectedValue);
      this.lastFocusedIndex = at;
      requestAnimationFrame(() => {
        this.paint("selected-option-color", at);
        this.syncActive();
      });
    }
    handleOptionClick(e) {
      const byKey = e.type === "keypress";
      if (byKey) e.preventDefault();
      if (!byKey || e.key === "Enter") {
        const drop = this.template.querySelector(".drop");
        if (drop !== null) {
          drop.classList.remove("slds-is-open");
          this.isDropdownOpen = false;
        }
      }
      e.stopPropagation();
      if (e.currentTarget.getAttribute("data-option") === "drop") {
        this.selectedLabel = e.currentTarget.getAttribute("data-label");
        this.selectedValue = e.currentTarget.getAttribute("data-value");
      }
      this.paint("slds-has-focus11", this.lastFocusedIndex);
      this.emitSelectionEvent();
      this.syncActive();
    }
    handleKeyDown(e) {
      const drop = this.template.querySelector(".drop");
      const items = this.items();
      const count = items.length;
      const letter = e.key.toLowerCase();
      if (e.key === "Escape" || e.key === "Tab") {
        if (drop.classList.contains("slds-is-open")) {
          drop.classList.remove("slds-is-open");
          this.isDropdownOpen = false;
        }
        const at = items.findIndex((el) => el.getAttribute("data-value") === this.selectedValue);
        this.lastFocusedIndex = at !== -1 ? at : 0;
        return;
      }
      if (/^[a-zA-Z]$/.test(letter)) {
        const from = (this.lastFocusedIndex + 1) % count;
        const hit = items.findIndex((_, i2) => items[(from + i2) % count].getAttribute("data-label")?.toLowerCase().startsWith(letter));
        if (hit !== -1) {
          this.lastFocusedIndex = (from + hit) % count;
          this.paint("slds-has-focus1", this.lastFocusedIndex);
          this.syncActive();
        }
        e.preventDefault();
      }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        if (!this.isDropdownOpen || count === 0) return;
        const step = e.key === "ArrowDown" ? 1 : -1;
        if (this.lastFocusedIndex === void 0 || this.lastFocusedIndex === null) this.lastFocusedIndex = step === 1 ? 0 : count - 1;
        else this.lastFocusedIndex = (this.lastFocusedIndex + step + count) % count;
        this.paint("slds-has-focus1", this.lastFocusedIndex);
        this.syncActive();
        e.preventDefault();
      } else if (e.key === "Enter" || e.code === "Space") {
        const wasOpen = drop.classList.contains("slds-is-open");
        drop.classList.toggle("slds-is-open", !wasOpen);
        this.isDropdownOpen = !wasOpen;
        if (this.lastFocusedIndex === void 0) {
          const at = items.findIndex((el) => el.getAttribute("data-value") === this.selectedValue);
          this.lastFocusedIndex = at !== -1 ? at : 0;
        }
        requestAnimationFrame(() => {
          items.forEach((item, i2) => {
            const row = item.querySelector(".focusn");
            if (!row) return;
            if (i2 === this.lastFocusedIndex) {
              row.classList.add("selected-option-color");
              row.classList.remove("slds-has-focus1");
              row.scrollIntoView({
                block: "nearest"
              });
              this.selectedLabel = item.getAttribute("data-label");
              this.selectedValue = item.getAttribute("data-value");
              this.emitSelectionEvent();
            } else {
              row.classList.remove("selected-option-color");
              row.classList.remove("slds-has-focus1");
            }
          });
          this.syncActive();
        });
        e.preventDefault();
      }
    }
    emitSelectionEvent() {
      this.dispatchEvent(new CustomEvent("dropdownchange", {
        detail: {
          value: this.selectedValue,
          fieldName: this.fieldName
        },
        bubbles: true,
        composed: true
      }));
    }
    preventOptionMouseDown(e) {
      e.preventDefault();
    }
    /*LWC compiler v9.7.1*/
  };
  registerDecorators(EnhancedDropdown, {
    publicProps: {
      selectedValue: {
        config: 3
      },
      selectedLabel: {
        config: 3
      },
      fieldName: {
        config: 3
      },
      showSeparator: {
        config: 3
      },
      showFieldInstFlag: {
        config: 3
      },
      fieldInstruction: {
        config: 3
      },
      separatorIndex: {
        config: 3
      },
      options: {
        config: 3
      },
      errorMsg: {
        config: 3
      },
      errorMsgFlag: {
        config: 3
      }
    },
    publicMethods: ["setErrorState", "clearError", "focusCombobox", "readError"],
    track: {
      _options: 1,
      hasError: 1
    },
    fields: ["_showSeparator", "_showFieldInstFlag", "_separatorIndex", "_selectedLabel", "_selectedValue", "_fieldName", "_fieldInstruction", "_errorMsgFlag", "_errorMsg", "_uid", "_rawOptions", "activeDescendantId", "isDropdownOpen", "lastFocusedIndex", "hoverWired", "handleDocumentClick", "runOnce", "retryAttempts"]
  });
  var __lwc_component_class_internal17 = registerComponent(EnhancedDropdown, {
    tmpl: enhancedDropdown_default2,
    sel: "c-enhanced-dropdown",
    apiVersion: 66
  });
  var enhancedDropdown_default3 = __lwc_component_class_internal17;

  // myedd-app/modules/c/registration/registration.html
  var $fragment114 = parseFragment`<a href="javascript:void(0)" class="skip-link${0}"${2}>Skip to Main Content</a>`;
  var $fragment211 = parseFragment`<strong${"a0:id"}${3}></strong>`;
  var $fragment37 = parseFragment`<h1 class="edd-mr-bottom-header comp-header${0}" data-id="skip-content"${2}>${"t1"}</h1>`;
  var $fragment45 = parseFragment`<a href="javascript:void(0)" class="intro-text${0}"${2}>${"t1"}</a>`;
  var $fragment55 = parseFragment`<h1 class="edd-mr-bottom-header comp-header${0}" data-id="skip-content"${2}>${"t1"}</h1>`;
  var $fragment65 = parseFragment`<div class="edd-form-information${0}"${2}><h1 class="edd-mr-bottom comp-header${0}" data-id="skip-content"${2}>${"t2"}</h1><p class="edd-mr-bottom intro-text${0}"${2}>${"t4"}</p><p class="edd-mr-bottom${0}"${2}><span class="edd-required fw-bold${0}"${2}>*</span>${"t8"}</p></div>`;
  var $fragment74 = parseFragment`<div class="form-element edd-mr-bottom${0}"${2}><div class="d-flex${0}"${2}><span class="required-label${0}"${2}>*</span><div class="edd-checkbox${0}"${2}><input class="edd-checkbox__input${0}" type="checkbox"${"a5:id"} required autocomplete="off"${"a5:aria-label"}${"a5:aria-describedby"}${2}><label class="edd-checkbox__label body-text${0}"${"a6:for"}${2}>${"t7"}</label></div></div><div${3}><p${"a9:id"} class="edd-alert-text text-danger alert-margin d-none d-flex terms-conditions${0}"${2}><span class="ca-gov-icon-warning-circle edd-required pe-2${0}"${2}></span>${"t11"}</p></div></div>`;
  var $fragment83 = parseFragment`<div class="form-element edd-mr-bottom${0}"${2}><button type="submit" class="edd-btn edd-btn-primary${0}"${2}>${"t2"}</button></div>`;
  var $fragment92 = parseFragment`<section role="dialog" tabindex="-1" aria-modal="true"${"a0:aria-labelledby"} class="slds-modal slds-fade-in-open${0}"${2}><div class="slds-modal__container modal_container_loader${0}"${2}><div class="slds-modal__content slds-p-around_medium${0}"${2}><div class="demo-only${0}" style="height: 6rem; position: relative;"${2}><div class="slds-spinner_container${0}"${2}><div role="status" class="slds-spinner slds-spinner_medium slds-spinner_brand${0}"${2}><span class="slds-assistive-text${0}"${2}>Loading</span><div class="slds-spinner__dot-a${0}"${2}></div><div class="slds-spinner__dot-b${0}"${2}></div></div></div></div></div></div></section>`;
  var $fragment102 = parseFragment`<div class="slds-backdrop slds-backdrop_open${0}" role="presentation"${2}></div>`;
  var $fragment115 = parseFragment`<div class="slds-modal__content slds-p-around_medium${0}"${"a0:id"}${2}><div class="body-text${0}"${2}>${"t2"}</div></div>`;
  var $fragment123 = parseFragment`<div class="slds-text-align--center slds-clearfix${0}"${2}><button data-id="closeButton" class="edd-btn edd-btn-primary slds-p-around_xx-small slds-float_right${0}"${2}>${"t2"}</button></div>`;
  var stc014 = {
    "pageName": "scpregistration"
  };
  var stc111 = {
    classMap: {
      "container-fluid": true,
      "white-background": true,
      "main-content": true
    },
    key: 4
  };
  var stc27 = {
    classMap: {
      "row": true,
      "justify-content-md-center": true,
      "edd-body": true
    },
    key: 5
  };
  var stc37 = {
    classMap: {
      "col": true,
      "col-lg-6": true,
      "center-div": true
    },
    key: 6
  };
  var stc47 = {
    classMap: {
      "left-div-form": true
    },
    key: 7
  };
  var stc56 = {
    classMap: {
      "edd-form-information": true
    },
    key: 8
  };
  var stc65 = {
    classMap: {
      "intro-text": true
    },
    key: 13
  };
  var stc74 = {
    classMap: {
      "pt-30": true
    },
    key: 17
  };
  var stc84 = {
    classMap: {
      "intro-text": true
    },
    key: 21
  };
  var stc94 = {
    classMap: {
      "pt-30": true
    },
    key: 23
  };
  var stc103 = {
    classMap: {
      "edd-mr-top-bottom": true
    },
    attrs: {
      "data-id": "systemMaintCard"
    },
    key: 25
  };
  var stc113 = {
    classMap: {
      "edd-form-information": true
    },
    key: 29
  };
  var stc123 = {
    classMap: {
      "form-element": true,
      "edd-mr-bottom": true
    },
    key: 30
  };
  var stc133 = {
    "data-comp": "email-input"
  };
  var stc143 = {
    classMap: {
      "form-element": true,
      "edd-mr-bottom": true
    },
    key: 32
  };
  var stc153 = {
    "data-comp": "confirm-email-input"
  };
  var stc163 = {
    classMap: {
      "form-element": true,
      "edd-mr-bottom": true
    },
    key: 34
  };
  var stc173 = {
    "data-comp": "password-input"
  };
  var stc183 = {
    classMap: {
      "form-element": true,
      "edd-mr-bottom": true
    },
    key: 36
  };
  var stc193 = {
    "data-comp": "confirm-password-input"
  };
  var stc20 = {
    classMap: {
      "form-element": true,
      "edd-mr-bottom": true
    },
    key: 38
  };
  var stc21 = {
    classMap: {
      "form-group": true
    },
    key: 39
  };
  var stc222 = {
    classMap: {
      "form-element": true,
      "edd-mr-bottom": true,
      "selectQuestion-combo": true
    },
    key: 40
  };
  var stc232 = {
    "data-id": "childModal"
  };
  var stc242 = {
    slotAssignment: "content",
    key: 51
  };
  var stc252 = {
    slotAssignment: "footer",
    key: 54
  };
  function tmpl18($api, $cmp, $slotset, $ctx) {
    const { b: api_bind, sp: api_static_part, st: api_static_fragment, c: api_custom_element, gid: api_scoped_id, d: api_dynamic_text, t: api_text, h: api_element } = $api;
    const { _m0, _m1, _m2, _m3, _m4, _m5, _m6, _m7, _m8, _m9, _m10, _m11, _m12, _m13, _m14, _m15, _m16 } = $ctx;
    return [api_static_fragment($fragment114, 1, [api_static_part(0, {
      on: _m1 || ($ctx._m1 = {
        "click": api_bind($cmp.handleSkipLink)
      })
    }, null)]), api_custom_element("c-global-header", globalHeader_default3, {
      props: stc014,
      key: 2,
      on: _m2 || ($ctx._m2 = {
        "trackmodal": api_bind($cmp.handleModal)
      })
    }), $cmp.showModalPopup ? api_custom_element("c-modal-popup", modalPopup_default3, {
      props: {
        "navigate": $cmp.navigate,
        "content": $cmp.content,
        "modalSize": "small"
      },
      key: 3,
      on: _m3 || ($ctx._m3 = {
        "modalclose": api_bind($cmp.modelPopupClicked)
      })
    }) : null, api_element("div", stc111, [api_element("div", stc27, [api_element("div", stc37, [api_element("div", stc47, [api_element("div", stc56, [$cmp.registrationSuccessful ? api_static_fragment($fragment211, 10, [api_static_part(0, {
      attrs: {
        "id": api_scoped_id("strongDemo")
      }
    }, null)]) : null, $cmp.registrationSuccessful ? api_static_fragment($fragment37, 12, [api_static_part(1, null, api_dynamic_text($cmp.label.successHeader))]) : null, $cmp.registrationSuccessful ? api_element("p", stc65, [api_custom_element("lightning-formatted-rich-text", formattedRichText_default3, {
      props: {
        "value": $cmp.successMessageWithEmail,
        "disableLinkify": true
      },
      key: 14
    }), api_static_fragment($fragment45, 16, [api_static_part(0, {
      on: _m5 || ($ctx._m5 = {
        "click": api_bind($cmp.sendEmailAfterEvent)
      })
    }, null), api_static_part(1, null, api_dynamic_text($cmp.label.successCardEmail))]), api_text(api_dynamic_text($cmp.label.Dot_Change))]) : null, $cmp.registrationSuccessful ? api_element("div", stc74, [api_custom_element("c-button", button_default3, {
      props: {
        "type": "primary",
        "name": "btn1",
        "label": $cmp.label.successCardButton
      },
      key: 18,
      on: _m6 || ($ctx._m6 = {
        "buttonclick": api_bind($cmp.redirectToLogin)
      })
    })]) : null, $cmp.registrationFailed ? api_static_fragment($fragment55, 20, [api_static_part(1, null, api_dynamic_text($cmp.label.failureHeader))]) : null, $cmp.registrationFailed ? api_element("p", stc84, [api_custom_element("lightning-formatted-rich-text", formattedRichText_default3, {
      props: {
        "value": $cmp.messages.failureMessage
      },
      key: 22
    })]) : null, $cmp.registrationFailed ? api_element("div", stc94, [api_custom_element("c-button", button_default3, {
      props: {
        "type": "primary",
        "name": "btn1",
        "label": $cmp.label.failureCardButton
      },
      key: 24,
      on: _m7 || ($ctx._m7 = {
        "buttonclick": api_bind($cmp.redirectToRegister)
      })
    })]) : null, $cmp.showSystemMaintenance ? api_element("div", stc103, [api_custom_element("c-card", card_default3, {
      props: {
        "type": $cmp.cardType,
        "header": $cmp.label.myEDDMaintenance,
        "body": $cmp.label.myEDDMaintenance_Content
      },
      key: 26
    })]) : null]), $cmp.showRegistrationComponent ? api_static_fragment($fragment65, 28, [api_static_part(2, null, api_dynamic_text($cmp.label.registerAccount)), api_static_part(4, null, api_dynamic_text($cmp.enterInformationText)), api_static_part(8, null, api_dynamic_text($cmp.label.required))]) : null, $cmp.showRegistrationComponent ? api_element("div", stc113, [api_element("div", stc123, [api_custom_element("c-input-email", inputEmail_default3, {
      attrs: stc133,
      props: {
        "name": "email",
        "label": $cmp.label.email,
        "id": api_scoped_id("email-input"),
        "placeholder": "",
        "required": $cmp.requiredField,
        "alertText": $cmp.emailAlertText,
        "languageSelected": $cmp.languageSpanish,
        "maxLength": $cmp.maxLength
      },
      key: 31,
      on: _m8 || ($ctx._m8 = {
        "change": api_bind($cmp.handleEmailChange)
      })
    })]), api_element("div", stc143, [api_custom_element("c-input-email", inputEmail_default3, {
      attrs: stc153,
      props: {
        "name": "confirm-email",
        "label": $cmp.label.confirmEmail,
        "exclude": $cmp.passwordTrue,
        "id": api_scoped_id("confirm-email-input"),
        "placeholder": "",
        "required": $cmp.requiredField,
        "maxLength": $cmp.maxLength
      },
      key: 33,
      on: _m9 || ($ctx._m9 = {
        "change": api_bind($cmp.handleConfirmEmailChange)
      })
    })]), api_element("div", stc163, [api_custom_element("c-input-password", inputPassword_default3, {
      attrs: stc173,
      props: {
        "name": "password",
        "label": $cmp.label.password,
        "id": api_scoped_id("password-input"),
        "placeholder": "",
        "validateSet": $cmp.passwordTrue,
        "required": $cmp.requiredField,
        "userEmail": $cmp.userEmail
      },
      key: 35,
      on: _m10 || ($ctx._m10 = {
        "change": api_bind($cmp.handlePasswordChange)
      })
    })]), api_element("div", stc183, [api_custom_element("c-input-password", inputPassword_default3, {
      attrs: stc193,
      props: {
        "name": "confirm-password",
        "label": $cmp.label.confirmPassword,
        "exclude": $cmp.passwordTrue,
        "id": api_scoped_id("confirm-password-input"),
        "placeholder": "",
        "validateSet": $cmp.passwordFalse,
        "required": $cmp.requiredField
      },
      key: 37,
      on: _m11 || ($ctx._m11 = {
        "change": api_bind($cmp.handleConfirmPasswordChange)
      })
    })]), $cmp.showLanguageOption ? api_element("div", stc20, [api_element("div", stc21, [$cmp.loadDropdown ? api_element("div", stc222, [api_custom_element("c-enhanced-dropdown", enhancedDropdown_default3, {
      props: {
        "showFieldInstFlag": "true",
        "fieldInstruction": $cmp.label.Registration_Written_Language_Instruction,
        "selectedValue": $cmp.selectedLanguage,
        "selectedLabel": $cmp.selectedLanguageLabel,
        "fieldName": $cmp.label.languagePreference,
        "options": $cmp.supportedLanguage
      },
      key: 41,
      on: _m12 || ($ctx._m12 = {
        "dropdownchange": api_bind($cmp.handleLanguageChange)
      })
    })]) : null])]) : null, $cmp.showAgreement ? api_static_fragment($fragment74, 43, [api_static_part(5, {
      on: _m13 || ($ctx._m13 = {
        "change": api_bind($cmp.checkboxChange),
        "keydown": api_bind($cmp.handleCheckboxKeydown)
      }),
      attrs: {
        "id": api_scoped_id("flexCheckDefault"),
        "aria-label": $cmp.checkboxAriaLabel,
        "aria-describedby": api_scoped_id("checkBoxError")
      }
    }, null), api_static_part(6, {
      attrs: {
        "for": api_scoped_id("flexCheckDefault")
      }
    }, null), api_static_part(7, null, api_dynamic_text($cmp.label.agreement)), api_static_part(9, {
      attrs: {
        "id": api_scoped_id("checkBoxError")
      }
    }, null), api_static_part(11, null, api_dynamic_text($cmp.alertText))]) : null, api_static_fragment($fragment83, 45, [api_static_part(1, {
      on: _m14 || ($ctx._m14 = {
        "click": api_bind($cmp.handleSubmit)
      })
    }, null), api_static_part(2, null, api_dynamic_text($cmp.label.submit))])]) : null]), $cmp.showLoader ? api_static_fragment($fragment92, 47, [api_static_part(0, {
      attrs: {
        "aria-labelledby": api_scoped_id("modal-heading-01")
      }
    }, null)]) : null, $cmp.showLoader ? api_static_fragment($fragment102, 49) : null])])]), api_custom_element("c-app-modal", appModal_default3, {
      attrs: stc232,
      props: {
        "headerName": $cmp.modalHeader,
        "modalSize": "small"
      },
      key: 50
    }, [api_element("div", stc242, [api_static_fragment($fragment115, 53, [api_static_part(0, {
      attrs: {
        "id": api_scoped_id("modal-content-id-1")
      }
    }, null), api_static_part(2, null, api_dynamic_text($cmp.modalBodyMsg))])]), api_element("div", stc252, [api_static_fragment($fragment123, 56, [api_static_part(1, {
      on: _m15 || ($ctx._m15 = {
        "click": api_bind($cmp.closeModal)
      })
    }, null), api_static_part(2, null, api_dynamic_text($cmp.label.Close))])])]), api_custom_element("c-global-footer", globalFooter_default3, {
      key: 57,
      on: _m16 || ($ctx._m16 = {
        "trackmodal": api_bind($cmp.handleModal)
      })
    })];
  }
  var registration_default2 = registerTemplate(tmpl18);
  tmpl18.stylesheets = [];
  tmpl18.stylesheetToken = "lwc-39p8vev8vl0";
  if (registration_default) {
    tmpl18.stylesheets.push.apply(tmpl18.stylesheets, registration_default);
  }
  if (empty_scoped_default) {
    tmpl18.stylesheets.push.apply(tmpl18.stylesheets, empty_scoped_default);
  }
  freezeTemplate(tmpl18);

  // myedd-app/modules/c/registration/registration.js
  var blank3 = (v) => v == null || v === "";
  var Registration = class extends LightningElement {
    constructor(...args) {
      super(...args);
      this.userEmail = void 0;
      this.emailAlertText = void 0;
      this.emailField = [];
      this.confirmEmailField = [];
      this.showRegistrationComponent = true;
      this.passwordTrue = true;
      this.passwordFalse = false;
      this.passwordField = [];
      this.confirmPasswordField = [];
      this.showLoader = false;
      this.gmailError = false;
      this.registrationSuccessful = false;
      this.registrationFailed = false;
      this.alertText = void 0;
      this.termsAndConditions = false;
      this.languageValue = void 0;
      this.localeValue = void 0;
      this.requiredField = true;
      this.successMessageWithEmail = void 0;
      this.languageChosen = void 0;
      this.runOnce = true;
      this.bypassValidation = void 0;
      this.languageSpanish = false;
      this.maxLength = 128;
      this.label = {
        email: labels_default.Email,
        confirmEmail: labels_default.Registration_Confirm_Email,
        password: labels_default.Password,
        confirmPassword: labels_default.Registration_Confirm_Password,
        languagePreference: labels_default.Registration_Written_Language_Preference,
        agreement: labels_default.Registration_Agreement,
        submit: labels_default.Registration_Submit,
        registerAccount: labels_default.Registration_Register_your_acc,
        enterInformation: labels_default.Registration_Enter_your_information,
        required: labels_default.Register_Reqiured,
        Gmail_Validation: labels_default.Gmail_Validation,
        languagePreferenceValidation: labels_default.Language_Preference,
        termsandconditionsValidation: labels_default.Terms_and_Conditions_Validation,
        Email_Address_Exists_in_Okta: labels_default.Email_Address_Exists_in_Okta,
        Email_Address_Exists_in_SF: labels_default.Email_Address_Exists_in_SF,
        Confirm_Email_Validation: labels_default.Confirm_Email_Validation,
        passwordNotMatch: labels_default.Password_does_not_match,
        passwordRequirements: labels_default.Registration_Password_must_meet_all_requirements,
        successCardEmail: labels_default.Registration_Success_Card_Email,
        successCardButton: labels_default.Back_To_Login,
        failureCardButton: labels_default.Registration_Failure_Card_Button,
        failureHeader: labels_default.Registration_Failed_Header,
        successHeader: labels_default.Registration_Page_Success_Header,
        Email_Resent: labels_default.Email_Resent,
        Resend_Email_Registration: labels_default.Resend_Email_Registration,
        Close: labels_default.Close,
        Dot_Change: labels_default.Dot_Change,
        Registration_Written_Language_Instruction: labels_default.Registration_Written_Language_Instruction,
        myEDDMaintenance: labels_default.myEDDMaintenance,
        myEDDMaintenance_Content: labels_default.myEDDMaintenance_Content
      };
      this.messages = {
        successMessage: labels_default.registration_success_card,
        failureMessage: labels_default.registration_failure_card
      };
      this.cardType = void 0;
      this.userEmailAddress = void 0;
      this.isModalActive = false;
      this.showAgreement = false;
      this.showLanguageOption = false;
      this.selectedLanguage = void 0;
      this.selectedLanguageLabel = void 0;
      this.supportedLanguage = [];
      this.supportedLanguageData = /* @__PURE__ */ new Map();
      this.skipLinkTriggered = void 0;
      this.validationsCompleted = false;
      this.loadDropdown = false;
      this.showSystemMaintenance = false;
      this.scrollingToCard = false;
      this.checkboxAriaLabel = void 0;
      this.showModalPopup = false;
      this.content = "You are about to leave myEDD. Your changes will not be saved.";
      this.navigate = void 0;
    }
    get modalHeader() {
      return this.label.Email_Resent;
    }
    get modalBodyMsg() {
      return this.label.Resend_Email_Registration;
    }
    get enterInformationText() {
      return this.label.enterInformation + " ";
    }
    field(which) {
      return this.template.querySelector(`[data-comp=${which}]`);
    }
    /** The written languages on offer; the one in the address starts out chosen. */
    loadSupportedLanguages() {
      getSupportedLanguageList().then((rows) => {
        if (!rows) return;
        for (const row of rows) {
          this.supportedLanguage = [...this.supportedLanguage, {
            label: row.Language_Name__c,
            value: row.Language_Code__c
          }];
          this.supportedLanguageData.set(row.Language_Code__c, row);
        }
        this.selectedLanguage = urlParam("language");
        this.selectedLanguageLabel = this.supportedLanguage.find((o) => o.value === this.selectedLanguage)?.label || "";
      }).catch(() => {
      });
    }
    handleLanguageChange(e) {
      this.selectedLanguage = e.detail.value;
    }
    modelPopupClicked() {
      this.showModalPopup = false;
      this.isModalActive = true;
      window.sessionStorage.setItem("isModalPopup", true);
    }
    connectedCallback() {
      const language = urlParam("language");
      this.languageChosen = language != null && language.length > 0 ? language : "en_US";
      if (language === "es") this.languageSpanish = true;
      this.checkboxAriaLabel = this.handleCheckboxLabel();
      this.showAgreement = false;
      this.showLanguageOption = false;
      this.loadSupportedLanguages();
      const encoded = urlParam("userEmail");
      if (encoded != null) {
        decodeEmail({
          encodedUserEmail: `${encodeURIComponent(encoded)}`,
          compName: "registration.js"
        }).then((email) => {
          if (email == null) return;
          this.successMessageWithEmail = this.messages.successMessage.replace("#", email);
          this.registrationSuccessful = true;
          this.userEmailAddress = email;
        }).catch(() => {
          this.cardType = "error";
        });
      }
      this.handleGmailValidationByPass();
      this.handleScreens();
      this._handler = this.handleBackRefresh.bind(this);
      window.addEventListener("hashchange", this._handler);
      this.loadDropdown = true;
    }
    disconnectedCallback() {
      window.removeEventListener("hashchange", this._handler);
    }
    handleBackRefresh() {
      this.handleScreens();
    }
    handleGmailValidationByPass() {
      byPassGmailValidation().then((row) => {
        this.bypassValidation = row.Bypass_Gmail_Validation__c;
      }).catch(() => {
      });
    }
    renderedCallback() {
      const heading = this.template.querySelector(".comp-header");
      if (heading != null) document.title = heading.innerHTML;
      if (!this.runOnce) return;
      this.runOnce = false;
      const submit = this.template.querySelector('button[type="submit"]');
      const email = this.field("email-input");
      if (email != null) email.focusInput();
      document.addEventListener("keyup", (e) => {
        if ((e.keyCode === 13 || e.key === "Enter") && submit != null) {
          if (window.sessionStorage.getItem("isModalPopup") === "true") {
            window.sessionStorage.setItem("isModalPopup", false);
            return;
          }
          if (this.skipLinkTriggered) this.skipLinkTriggered = false;
          else submit.click();
        }
      });
      Promise.all([loadStyle(this, resourceUrl.dropdown_ovrrides)]).catch(() => {
      });
    }
    handleEmailChange(e) {
      this.emailField = {
        email: e.detail.value,
        name: e.detail.name
      };
      this.userEmail = this.emailField.email;
    }
    handleConfirmEmailChange(e) {
      this.confirmEmailField = {
        email: e.detail.value,
        name: e.detail.name
      };
    }
    handlePasswordChange(e) {
      this.passwordField = {
        name: e.detail.name,
        passwordField: e.detail.passwordField,
        value: e.detail.userPassword
      };
    }
    handleConfirmPasswordChange(e) {
      this.confirmPasswordField = {
        name: e.detail.name,
        passwordField: e.detail.passwordField,
        value: e.detail.userPassword
      };
    }
    checkboxChange() {
      const note = this.template.querySelector(".terms-conditions");
      if (this.template.querySelector(".edd-checkbox__input").checked) {
        note.classList.add("d-none");
        this.termsAndConditions = true;
      } else {
        note.classList.remove("d-none");
        this.alertText = "" + this.label.termsandconditionsValidation;
        this.termsAndConditions = false;
      }
    }
    handleCheckboxKeydown(e) {
      if (e.key !== " " && e.code !== "Space" && e.key !== "Enter") return;
      e.preventDefault();
      e.stopPropagation();
      e.currentTarget.checked = !e.currentTarget.checked;
      this.checkboxChange();
    }
    /**
     * Check every field, show each field's own message, then ask the server
     * whether the email is free. The account is made only when all of it passes.
     */
    validateInputFields() {
      const email = this.field("email-input");
      const confirmEmail = this.field("confirm-email-input");
      const password = this.field("password-input");
      const confirmPassword = this.field("confirm-password-input");
      const typed = this.passwordField.value;
      const retyped = this.confirmPasswordField.value;
      const mismatch = blank3(retyped) || typed !== retyped;
      let passwordsOk = false;
      const emailOk = email.validateEmail();
      this.validationsCompleted = !emailOk;
      confirmEmail.validateConfirmEmail();
      if (this.emailField.email !== this.confirmEmailField.email) confirmEmail.showError(this.label.Confirm_Email_Validation);
      password.throwValidationIfFieldEmpty();
      const charactersOk = password.checkPasswordSpecialCharacter();
      confirmPassword.throwValidationIfFieldEmpty();
      if (password.passwordResult() == true) {
        if (mismatch) confirmPassword.showError(this.label.passwordNotMatch);
        else {
          confirmPassword.hideError();
          passwordsOk = true;
        }
      } else if (!blank3(typed)) {
        password.showError(this.label.passwordRequirements);
        if (mismatch) confirmPassword.showError(this.label.passwordNotMatch);
        else confirmPassword.hideError();
      } else if (!blank3(retyped)) {
        if (typed !== retyped) confirmPassword.showError(this.label.passwordNotMatch);
      } else confirmPassword.showError(this.label.passwordNotMatch);
      if (emailOk != true) return;
      const address = this.emailField.email;
      this.domain = address.substring(address.lastIndexOf("@") + 1);
      const proceed = () => {
        this.gmailError = true;
        if (address === this.confirmEmailField.email) {
          confirmEmail.hideError();
          if (passwordsOk && charactersOk) {
            this.validationsCompleted = true;
            this.creatingUserInOkta();
          }
        }
      };
      const taken = () => {
        email.showError(this.label.Email_Address_Exists_in_SF);
        this.gmailError = false;
        this.showLoader = false;
        this.validationsCompleted = true;
        this.focusOnFirstError();
      };
      getUniqueName({
        searchKey: address,
        pageName: "scpregistration"
      }).then((exists) => {
        if (exists == true) return taken();
        if (this.domain != "gmail.com" || this.bypassValidation) {
          proceed();
          this.validationsCompleted = true;
          this.focusOnFirstError();
          return void 0;
        }
        const local = address.substring(0, address.indexOf("@"));
        const mailbox = local.replace(/[,+.]/g, "");
        if (local.match(/[^.0-9A-Za-z!#$%&*/=?^_{|}-]/g) || local.split("").filter((ch) => ch == ".").length > 2) {
          this.gmailError = false;
          this.showLoader = false;
          email.showError(this.label.Gmail_Validation);
          this.validationsCompleted = true;
          this.focusOnFirstError();
          return void 0;
        }
        return getUniqueName({
          searchKey: mailbox
        }).then((sameMailbox) => sameMailbox == true ? taken() : proceed());
      });
    }
    resetSelectedValues() {
      this.showAgreement = true;
      this.showLanguageOption = true;
      this.termsAndConditions = false;
    }
    creatingUserInOkta() {
      const chosen = this.selectedLanguage != null ? this.supportedLanguageData.get(this.selectedLanguage) : null;
      if (chosen != null) {
        this.languageValue = chosen.Preferred_Language__c;
        this.localeValue = chosen.Locale__c;
        this.languageChosen = chosen.Language_Code__c;
      } else {
        this.languageValue = "en-US";
        this.localeValue = "en_US";
        this.languageChosen = "en_US";
      }
      if (!this.selectedLanguage || this.termsAndConditions !== true) return;
      this.showLoader = true;
      const failed = () => {
        this.showLoader = false;
        openSitePage("/s/scpregistration?language=" + this.languageChosen + "#failed");
      };
      oktaUserCreation({
        email: this.emailField.email,
        password: this.passwordField.value,
        language: this.languageValue,
        locale: this.localeValue
      }).then((result) => {
        if (result == "Created") {
          encodeEmail({
            userEmail: this.emailField.email
          }).then((encoded) => openSitePage("/s/scpregistration?language=" + this.languageChosen + "&userEmail=" + encoded + "#success")).catch(() => {
          });
        } else if (result == "User_exist_in_okta") {
          this.showLoader = false;
          this.field("email-input").showError(this.label.Email_Address_Exists_in_Okta);
          this.showRegistrationComponent = true;
        } else if (result == "Failed" || result == "CISIL Error") failed();
        else if (result === "IN_MAINTENANCE_MODE") {
          this.showLoader = false;
          this.cardType = "error";
          this.showSystemMaintenance = true;
        }
        this.focusOnFirstError();
      }).catch(failed);
    }
    /** Which screen to show follows the address hash: none, "success" or "failed". */
    handleScreens() {
      this.showAgreement = false;
      this.showLanguageOption = false;
      const state = hashState();
      if (state == "success") this.showRegistrationComponent = false;
      else if (state == "failed") {
        this.registrationFailed = true;
        this.showRegistrationComponent = false;
        this.registrationSuccessful = false;
      } else if (window.location.hash.length == 0) {
        this.showRegistrationComponent = true;
        this.registrationSuccessful = false;
        this.registrationFailed = false;
      }
      this.showLoader = false;
      this.resetSelectedValues();
    }
    handleSubmit() {
      this.validateInputFields();
      this.checkboxChange();
      this.focusOnFirstError();
    }
    focusOnFirstError() {
      if (!this.validationsCompleted) return;
      const fields = [this.field("email-input"), this.field("confirm-email-input"), this.field("password-input"), this.field("confirm-password-input")];
      let first = fields.find((f2) => f2?.hasError) || null;
      const checkbox = this.template.querySelector(".edd-checkbox__input");
      const note = this.template.querySelector(".terms-conditions");
      if (note && !note.classList.contains("d-none") && !first) first = checkbox;
      if (this.showSystemMaintenance && !first) {
        this.focusOnStatusCard();
        return;
      }
      if (!first) return;
      first.scrollIntoView({
        behavior: "smooth",
        block: "center"
      });
      if (typeof first.focusInput === "function") first.focusInput();
      else first.focus();
    }
    focusOnStatusCard() {
      if (this.scrollingToCard) return;
      this.scrollingToCard = true;
      const card = Array.from(this.template.querySelectorAll('[data-id="systemMaintCard"]')).find((el) => el.offsetHeight > 0);
      if (!card) {
        requestAnimationFrame(() => {
          this.scrollingToCard = false;
          this.focusOnStatusCard();
        });
        return;
      }
      const top = (window.pageYOffset || document.documentElement.scrollTop) + card.getBoundingClientRect().top - 70;
      window.scrollTo({
        top,
        behavior: "smooth"
      });
      this.scrollingToCard = false;
    }
    redirectToLogin() {
      openSitePage("/s/scplogin?language=" + this.languageChosen);
    }
    redirectToRegister() {
      window.history.replaceState({}, "", window.location.href.split("#")[0]);
      window.location.reload();
    }
    sendEmailAfterEvent() {
      sendEmailToControllerResend({
        emailAddress: this.userEmailAddress
      }).then(() => {
        this.template.querySelector('c-app-modal[data-id="childModal"]').displayModal(true);
        window.localStorage.setItem("modalClosed", true);
      }).catch(() => {
      });
    }
    closeModal() {
      const modal = this.template.querySelector('c-app-modal[data-id="childModal"]');
      if (!modal) return;
      modal.displayModal(false);
      window.localStorage.setItem("modalClosed", true);
    }
    handleModal(e) {
      e.preventDefault();
      e.stopPropagation();
      this.isModalActive = e.detail;
      window.sessionStorage.setItem("isModalPopup", true);
    }
    handleSkipLink() {
      this.skipLinkTriggered = true;
      const heading = this.template.querySelector('h1[data-id="skip-content"]');
      if (heading === null) return;
      this.template.querySelector(".main-content").scrollIntoView({
        behavior: "smooth"
      });
      heading.focus();
    }
    handleCheckboxLabel() {
      return "* " + this.label.agreement;
    }
    /*LWC compiler v9.7.1*/
  };
  registerDecorators(Registration, {
    fields: ["userEmail", "emailAlertText", "emailField", "confirmEmailField", "showRegistrationComponent", "passwordTrue", "passwordFalse", "passwordField", "confirmPasswordField", "showLoader", "gmailError", "registrationSuccessful", "registrationFailed", "alertText", "termsAndConditions", "languageValue", "localeValue", "requiredField", "successMessageWithEmail", "languageChosen", "runOnce", "bypassValidation", "languageSpanish", "maxLength", "label", "messages", "cardType", "userEmailAddress", "isModalActive", "showAgreement", "showLanguageOption", "selectedLanguage", "selectedLanguageLabel", "supportedLanguage", "supportedLanguageData", "skipLinkTriggered", "validationsCompleted", "loadDropdown", "showSystemMaintenance", "scrollingToCard", "checkboxAriaLabel", "showModalPopup", "content", "navigate"]
  });
  var __lwc_component_class_internal18 = registerComponent(Registration, {
    tmpl: registration_default2,
    sel: "c-registration",
    apiVersion: 66
  });
  var registration_default3 = __lwc_component_class_internal18;

  // myedd-app/modules/c/mfaChallenge/mfaChallenge.css
  function stylesheet16(token, useActualHostSelector, useNativeDirPseudoclass) {
    var shadowSelector = token ? "[" + token + "]" : "";
    var hostSelector = token ? "[" + token + "-host]" : "";
    var suffixToken = token ? "-" + token : "";
    return [useActualHostSelector ? ":host {" : hostSelector + " {", "--edd-primary-color: #046B99;--edd-default-font-color: #333333;--edd-primary-font-color: #FFFFFF;--edd-default-font-size: 20px;--edd-default-font-family: 'Public Sans', sans-serif;--edd-danger-color: #D24532;--edd-input-focus-color: #9746FF;--edd-secondary-button-color: #555555;--edd-understated-color: #E1F2F7;--edd-success-color: #16872E;--edd-warning-color: #FDB81E;--edd-btn-default-border-color: #555555;--edd-hover-color: #B55E00;--edd-secondary-font-family: 'Bree Serif', sans-serif;--edd-default-letter-spacing: 0.3px;--edd-default-line-height: 30px;--edd-default-line-height-mobile: 30px;}*", shadowSelector, " {font-family: var(--edd-default-font-family);font-size: var(--edd-default-font-size);color: var(--edd-default-font-color);line-height: var(--edd-default-line-height);letter-spacing: var(--edd-default-letter-spacing);}.container-fluid", shadowSelector, " {background-color: #ffffff;}.edd-form-information", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .edd-mr-bottom-header", shadowSelector, " {margin-bottom: 30px;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 45px;}.edd-mr-top-bottom", shadowSelector, " {margin-top: 30px !important;margin-bottom: 30px !important;}h1", shadowSelector, ",h2", shadowSelector, ",h3", shadowSelector, ",h4", shadowSelector, ",h5", shadowSelector, ",h6", shadowSelector, ",button", shadowSelector, ",button", shadowSelector, " label", shadowSelector, " {font-family: var(--edd-secondary-font-family);}button", shadowSelector, " label", shadowSelector, " {color: var(--edd-primary-font-color);font-weight: normal;}a", shadowSelector, " {color: var(--edd-primary-color);background-image: -webkit-linear-gradient(right, var(--edd-primary-color) 50%, transparent 50%);background-image: -moz-linear-gradient(right, var(--edd-primary-color) 50%, transparent 50%);background-image: linear-gradient(to right, var(--edd-primary-color) 50%, transparent 50%);background-repeat: repeat-x;background-size: 2px 1px;background-position: center bottom 4%;background-origin: padding-box;text-decoration: none !important;}.form-select", shadowSelector, " {background-image: url('/sfsites/c/resource/ca_icons/caret-down-solid.svg') !important;}.white-background", shadowSelector, " {background-color: #fff;}.white-text", shadowSelector, " {color: #fff;}.edd-required", shadowSelector, " {color: var(--edd-danger-color);font-weight: bold;font-size: 20px;line-height: unset;}.form-group", shadowSelector, " {margin-bottom: unset;}.left-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0 0 28px;}.center-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0 0 20px;}.edd-form", shadowSelector, " .edd-link-bottom", shadowSelector, " {padding: 0 0 35px;}.edd-body", shadowSelector, " {min-height: 600px;}.required-label", shadowSelector, " {color: var(--edd-danger-color) !important;font-weight: bold;}.slds-form-element__help", shadowSelector, ",.slds-form-element__helper", shadowSelector, " {--bs-text-opacity: 1;color: rgba(var(--bs-danger-rgb), var(--bs-text-opacity)) !important;font-family: var(--edd-default-font-family) !important;font-size: var(--edd-default-font-size) !important;}input:not([type='checkbox'], [type='radio'])", shadowSelector, ",select", shadowSelector, " {height: 60px;border-radius: 15px;border-color: #888888;border: 1px solid #888888;margin-bottom: 8px;margin-top: 8px;}.form-control:focus", shadowSelector, ",.form-select:focus", shadowSelector, " {box-shadow: unset !important;}input:focus", shadowSelector, ",.edd-input:focus", shadowSelector, " {border: 2px solid #9746FF;outline: unset !important;}.edd-btn:focus", shadowSelector, " {}.edd-password-toggle", shadowSelector, " {float: right;font-size: 20px;cursor: pointer;display: flex;align-items: center;justify-content: unset;position: relative;width: 79px;color: #006892;line-height: 18px;}.ca-gov-icon-eye", shadowSelector, ':before {content: "\\e91f";color: #006892;font-size: 30px;line-height: 45px;}.ca-gov-icon-eye-slash', shadowSelector, " {color: #006892;font-size: 30px;}.card-default", shadowSelector, " {background-color: var(--edd-default-color);}.card-understated", shadowSelector, " {background-color: var(--edd-understated-color);}.card-error", shadowSelector, " {background-color: var(--edd-danger-color);color: white !important;}.card-success", shadowSelector, " {background-color: var(--edd-success-color);color: white !important;}.card-primary", shadowSelector, " {background-color: var(--edd-primary-color);color: white !important;}.card-warning", shadowSelector, " {background-color: var(--edd-warning-color);color: #333333 !important;}.card-understated2", shadowSelector, " {background-color: var(--edd-understated-color);}.card-style", shadowSelector, " {min-height: 2.625rem;font-size: 16px;padding-top: 0.5em;}.card-body", shadowSelector, " {font-size: 16px;}.card-default-border", shadowSelector, " {border-color: var(--edd-default-color);}.card-understated-border", shadowSelector, " {border-color: var(--edd-understated-color);}.card-error-border", shadowSelector, " {border-color: var(--edd-danger-color);}.card-success-border", shadowSelector, " {border-color: var(--edd-success-color);}.card-primary-border", shadowSelector, " {border-color: #17A2B8;}.card-warning-border", shadowSelector, " {border-color: var(--edd-warning-color);}.card-understated2-border", shadowSelector, " {border-color: var(--edd-understated-color);}.padding-after-icon", shadowSelector, " {padding-right: 0.5rem;}.edd-btn", shadowSelector, " {border-radius: 15px;min-height: 60px;padding: 15px 22px;}.edd-btn", shadowSelector, ",.edd-btn-large", shadowSelector, " {width: 100%;font-size: 21px;}.btn:focus", shadowSelector, " {border: none;}.edd-btn-primary", shadowSelector, " {color: var(--edd-primary-font-color);background-color: var(--edd-primary-color);border: 1px solid var(--edd-primary-color);}.edd-btn-primary:hover", shadowSelector, " {color: #fff;background-color: #035376;border: 1px solid #035376;}.edd-btn-secondary", shadowSelector, " {color: var(--edd-secondary-button-color);background-color: whitesmoke;border: 1px solid var(--edd-secondary-button-color);}.edd-btn-secondary:hover", shadowSelector, " {color: #02374e;background-color: #fff;border: 1px solid#000;}button", shadowSelector, " .edd-icon", shadowSelector, " {color: #ffff;font-size: 30px !important;padding-right: 13px;}.valid", shadowSelector, ",.valid", shadowSelector, " i", shadowSelector, ",.valid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-success-color);}.invalid", shadowSelector, ",.invalid", shadowSelector, " i", shadowSelector, ",.invalid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-danger-color);}@media only screen and (min-width : 300px) {.left-div-form", shadowSelector, " {margin: 31px 0 50px;}.bottom-footer", shadowSelector, " {text-align: center;}}@media only screen and (max-width : 400px) {.edd-btn", shadowSelector, " label", shadowSelector, " {word-break: break-word;}}@media only screen and (min-width : 768px) {.left-div-form", shadowSelector, " {margin: 42px 0 50px;}.edd-btn", shadowSelector, " {min-width: 8.125rem;width: auto;}.edd-btn-large", shadowSelector, " {min-height: 44px;height: auto;min-width: 220px;width: auto;}.bottom-footer", shadowSelector, " {text-align: start;}.help-links", shadowSelector, " li", shadowSelector, " {padding-right: 30px;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-right: 1rem !important;margin-bottom: 0.5rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-left: 1rem !important;margin-bottom: 0.5rem !important;}}@media only screen and (min-width : 1200px) {.button-style", shadowSelector, " {width: 30%;}.left-div-form", shadowSelector, " {margin: 40px 0 50px;}.w-max-content", shadowSelector, " {width: max-content;}}@media only screen and (min-width : 1440px) {.button-style", shadowSelector, " {width: 30%;}.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 9.5em 0em !important;}.left-div-form", shadowSelector, " {margin: 40px 0 50px;}ul.navbar-nav", shadowSelector, " li", shadowSelector, " {padding: 0em 2em 0em 2em;}.nav-icon", shadowSelector, " {font-size: 32px;}}@media screen and (max-width : 1680px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 8.4em 0em !important;}}@media screen and (max-width : 1440px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 5.5em 0em !important;}}@media screen and (max-width : 1366px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 4.5em 0em !important;}}@media screen and (max-width : 1280px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 1em 0em !important;}}@media screen and (max-width : 768px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0px 28px 0px 28px !important;}.help-links", shadowSelector, " {text-align: center;}.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, "::after {content: '|';padding: 5px;color: #fff;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 35px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 25px;}}@media screen and (min-width : 769px) {.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 45px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .language-link-div.edd-mr-bottom", shadowSelector, " {margin-bottom: 26px;}}@media only screen and (width:768px) {.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, "::after {content: '';}}input", shadowSelector, "::-ms-reveal {display: none;}.message-header", shadowSelector, " {font-size: 28.8px;}.message-body", shadowSelector, " {line-height: 40px;letter-spacing: 0.3px;}.edd-input-error", shadowSelector, " {box-sizing: border-box;border: 2px solid var(--edd-danger-color) !important;}@media only screen and (width:768px) {", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 18px !important;}}", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 20px !important;--lwc-heightInput: 60px !important;--slds-c-input-radius-border: 15px !important;--slds-c-input-color-border: #888888 !important;--lwc-colorBorderError: var(--edd-danger-color) !important;}", useActualHostSelector ? ":host .selectQuestion-combo" : hostSelector + " .selectQuestion-combo", shadowSelector, " {--slds-c-input-shadow: unset !important;}.icon-bgcolor", shadowSelector, " {background-color: #daa520;}.iconspace", shadowSelector, " {padding-right: 5px;}.pt-30", shadowSelector, " {padding-top: 30px;}.ft-inherit", shadowSelector, " {font-size: inherit;line-height: inherit;letter-spacing: inherit;}h1", shadowSelector, " {font-size: 36px;line-height: 44px;letter-spacing: 0.3px;}.help-text", shadowSelector, ",.intro-text", shadowSelector, ",.help-text", shadowSelector, ">*", shadowSelector, ",.intro-text", shadowSelector, ">*", shadowSelector, " {font-size: 24px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ",.body-text", shadowSelector, ",.body-text", shadowSelector, ">*", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}button", shadowSelector, ",button", shadowSelector, " label", shadowSelector, " {font-size: 21px;line-height: 26px;letter-spacing: 0.7px;}.req-text", shadowSelector, ",.req-text", shadowSelector, " *", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}@media only screen and (max-width : 769px) {h1", shadowSelector, " {font-size: 32px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ", .help-text", shadowSelector, ", .intro-text", shadowSelector, ", .body-text", shadowSelector, ", .help-text", shadowSelector, ">*", shadowSelector, ", .intro-text", shadowSelector, ">*", shadowSelector, ", .body-text", shadowSelector, ">*", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.1px;}.edd-grp-btn-bottom", shadowSelector, " {margin-bottom: 1rem;}}.form-control-label", shadowSelector, " {line-height: 30px;}.text-danger", shadowSelector, " {color: #D24532 !important;line-height: 24px;}.skip-link", shadowSelector, " {position: absolute;top: -2px;z-index: 9999;font-size: 15px;margin-left: 10px;background: #fffbfb;border-bottom-right-radius: 5px;padding: 0 8px;left: 50% !important;transform: translate(-50%, -100%);clip: unset;border-bottom-left-radius: 5px;}.skip-link:focus", shadowSelector, " {transform: translate(-50%, 0%);}.skip-link:hover", shadowSelector, " {color: var(--edd-default-font-color);text-decoration: underline !important;}h1:focus-visible", shadowSelector, " {outline: unset;}.main-content", shadowSelector, ' {min-height: unset;}[type="checkbox"]:not(:checked)', shadowSelector, ',[type="checkbox"]:checked', shadowSelector, ' {position: absolute;left: -9999px;}[type="checkbox"]:not(:checked)', shadowSelector, "+label", shadowSelector, ',[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, ' {display: inline-block;margin-left: 0.5rem;}[type="checkbox"]:not(:checked)', shadowSelector, "+label", shadowSelector, ':before,[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, `:before {content: '';position: absolute;left: 0px;top: 7px;width: 25px;height: 25px;border: 2px solid #888888;background: #ffffff;border-radius: 2px;box-shadow: inset 0 1px 3px rgba(0, 0, 0, .1);}[type="checkbox"]:not(:checked)`, shadowSelector, "+label", shadowSelector, ':after,[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, `:after {content: '';position: absolute;top: 9px;left: 8px;font-size: 20px;line-height: 1.2;color: #0070D2;transition: all .2s;font-weight: bold;transform: rotate(45deg) !important;height: 15px;width: 9px;border-bottom: 4px solid #0070D2;border-right: 4px solid #0070D2;}[type="checkbox"]:not(:checked)`, shadowSelector, "+label", shadowSelector, ':after {opacity: 0;transform: scale(0);}[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, ':after {opacity: 1;transform: scale(1);}[type="checkbox"]:disabled:not(:checked)', shadowSelector, "+label", shadowSelector, ':before,[type="checkbox"]:disabled:checked', shadowSelector, "+label", shadowSelector, ':before {box-shadow: none;border-color: #888888;background-color: #dddddd;}[type="checkbox"]:disabled:checked', shadowSelector, "+label", shadowSelector, ':after {color: #999999;}[type="checkbox"]:disabled', shadowSelector, "+label", shadowSelector, " {color: #aaaaaa;}.noBottomMargin", shadowSelector, " {margin-bottom: 0 !important;}", useActualHostSelector ? ":host {" : hostSelector + " {", "display: grid;grid-template-rows: auto 1fr auto;grid-template-columns: 100%;min-height: 100vh;min-height: 100svh;}.button-width", shadowSelector, " {width: 100% !important;}@media only screen and (min-width : 1200px) {.button-width", shadowSelector, " {width: 30% !important;}}"].join("");
  }
  var mfaChallenge_default = [stylesheet16];

  // myedd-app/modules/c/mfaChallengeFactorType/mfaChallengeFactorType.css
  function stylesheet17(token, useActualHostSelector, useNativeDirPseudoclass) {
    var shadowSelector = token ? "[" + token + "]" : "";
    var hostSelector = token ? "[" + token + "-host]" : "";
    var suffixToken = token ? "-" + token : "";
    return [useActualHostSelector ? ":host {" : hostSelector + " {", "--edd-primary-color: #046B99;--edd-default-font-color: #333333;--edd-primary-font-color: #FFFFFF;--edd-default-font-size: 20px;--edd-default-font-family: 'Public Sans', sans-serif;--edd-danger-color: #D24532;--edd-input-focus-color: #9746FF;--edd-secondary-button-color: #555555;--edd-understated-color: #E1F2F7;--edd-success-color: #16872E;--edd-warning-color: #FDB81E;--edd-btn-default-border-color: #555555;--edd-hover-color: #B55E00;--edd-secondary-font-family: 'Bree Serif', sans-serif;--edd-default-letter-spacing: 0.3px;--edd-default-line-height: 30px;--edd-default-line-height-mobile: 30px;}*", shadowSelector, " {font-family: var(--edd-default-font-family);font-size: var(--edd-default-font-size);color: var(--edd-default-font-color);line-height: var(--edd-default-line-height);letter-spacing: var(--edd-default-letter-spacing);}.container-fluid", shadowSelector, " {background-color: #ffffff;}.edd-form-information", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .edd-mr-bottom-header", shadowSelector, " {margin-bottom: 30px;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 45px;}.edd-mr-top-bottom", shadowSelector, " {margin-top: 30px !important;margin-bottom: 30px !important;}h1", shadowSelector, ",h2", shadowSelector, ",h3", shadowSelector, ",h4", shadowSelector, ",h5", shadowSelector, ",h6", shadowSelector, ",button", shadowSelector, ",button", shadowSelector, " label", shadowSelector, " {font-family: var(--edd-secondary-font-family);}button", shadowSelector, " label", shadowSelector, " {color: var(--edd-primary-font-color);font-weight: normal;}a", shadowSelector, " {color: var(--edd-primary-color);background-image: -webkit-linear-gradient(right, var(--edd-primary-color) 50%, transparent 50%);background-image: -moz-linear-gradient(right, var(--edd-primary-color) 50%, transparent 50%);background-image: linear-gradient(to right, var(--edd-primary-color) 50%, transparent 50%);background-repeat: repeat-x;background-size: 2px 1px;background-position: center bottom 4%;background-origin: padding-box;text-decoration: none !important;}.form-select", shadowSelector, " {background-image: url('/sfsites/c/resource/ca_icons/caret-down-solid.svg') !important;}.white-background", shadowSelector, " {background-color: #fff;}.white-text", shadowSelector, " {color: #fff;}.edd-required", shadowSelector, " {color: var(--edd-danger-color);font-weight: bold;font-size: 20px;line-height: unset;}.form-group", shadowSelector, " {margin-bottom: unset;}.left-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0 0 28px;}.center-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0 0 20px;}.edd-form", shadowSelector, " .edd-link-bottom", shadowSelector, " {padding: 0 0 35px;}.edd-body", shadowSelector, " {min-height: 600px;}.required-label", shadowSelector, " {color: var(--edd-danger-color) !important;font-weight: bold;}.slds-form-element__help", shadowSelector, ",.slds-form-element__helper", shadowSelector, " {--bs-text-opacity: 1;color: rgba(var(--bs-danger-rgb), var(--bs-text-opacity)) !important;font-family: var(--edd-default-font-family) !important;font-size: var(--edd-default-font-size) !important;}input:not([type='checkbox'], [type='radio'])", shadowSelector, ",select", shadowSelector, " {height: 60px;border-radius: 15px;border-color: #888888;border: 1px solid #888888;margin-bottom: 8px;margin-top: 8px;}.form-control:focus", shadowSelector, ",.form-select:focus", shadowSelector, " {box-shadow: unset !important;}input:focus", shadowSelector, ",.edd-input:focus", shadowSelector, " {border: 2px solid #9746FF;outline: unset !important;}.edd-btn:focus", shadowSelector, " {}.edd-password-toggle", shadowSelector, " {float: right;font-size: 20px;cursor: pointer;display: flex;align-items: center;justify-content: unset;position: relative;width: 79px;color: #006892;line-height: 18px;}.ca-gov-icon-eye", shadowSelector, ':before {content: "\\e91f";color: #006892;font-size: 30px;line-height: 45px;}.ca-gov-icon-eye-slash', shadowSelector, " {color: #006892;font-size: 30px;}.card-default", shadowSelector, " {background-color: var(--edd-default-color);}.card-understated", shadowSelector, " {background-color: var(--edd-understated-color);}.card-error", shadowSelector, " {background-color: var(--edd-danger-color);color: white !important;}.card-success", shadowSelector, " {background-color: var(--edd-success-color);color: white !important;}.card-primary", shadowSelector, " {background-color: var(--edd-primary-color);color: white !important;}.card-warning", shadowSelector, " {background-color: var(--edd-warning-color);color: #333333 !important;}.card-understated2", shadowSelector, " {background-color: var(--edd-understated-color);}.card-style", shadowSelector, " {min-height: 2.625rem;font-size: 16px;padding-top: 0.5em;}.card-body", shadowSelector, " {font-size: 16px;}.card-default-border", shadowSelector, " {border-color: var(--edd-default-color);}.card-understated-border", shadowSelector, " {border-color: var(--edd-understated-color);}.card-error-border", shadowSelector, " {border-color: var(--edd-danger-color);}.card-success-border", shadowSelector, " {border-color: var(--edd-success-color);}.card-primary-border", shadowSelector, " {border-color: #17A2B8;}.card-warning-border", shadowSelector, " {border-color: var(--edd-warning-color);}.card-understated2-border", shadowSelector, " {border-color: var(--edd-understated-color);}.padding-after-icon", shadowSelector, " {padding-right: 0.5rem;}.edd-btn", shadowSelector, " {border-radius: 15px;min-height: 60px;padding: 15px 22px;}.edd-btn", shadowSelector, ",.edd-btn-large", shadowSelector, " {width: 100%;font-size: 21px;}.btn:focus", shadowSelector, " {border: none;}.edd-btn-primary", shadowSelector, " {color: var(--edd-primary-font-color);background-color: var(--edd-primary-color);border: 1px solid var(--edd-primary-color);}.edd-btn-primary:hover", shadowSelector, " {color: #fff;background-color: #035376;border: 1px solid #035376;}.edd-btn-secondary", shadowSelector, " {color: var(--edd-secondary-button-color);background-color: whitesmoke;border: 1px solid var(--edd-secondary-button-color);}.edd-btn-secondary:hover", shadowSelector, " {color: #02374e;background-color: #fff;border: 1px solid#000;}button", shadowSelector, " .edd-icon", shadowSelector, " {color: #ffff;font-size: 30px !important;padding-right: 13px;}.valid", shadowSelector, ",.valid", shadowSelector, " i", shadowSelector, ",.valid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-success-color);}.invalid", shadowSelector, ",.invalid", shadowSelector, " i", shadowSelector, ",.invalid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-danger-color);}@media only screen and (min-width : 300px) {.left-div-form", shadowSelector, " {margin: 31px 0 50px;}.bottom-footer", shadowSelector, " {text-align: center;}}@media only screen and (max-width : 400px) {.edd-btn", shadowSelector, " label", shadowSelector, " {word-break: break-word;}}@media only screen and (min-width : 768px) {.left-div-form", shadowSelector, " {margin: 42px 0 50px;}.edd-btn", shadowSelector, " {min-width: 8.125rem;width: auto;}.edd-btn-large", shadowSelector, " {min-height: 44px;height: auto;min-width: 220px;width: auto;}.bottom-footer", shadowSelector, " {text-align: start;}.help-links", shadowSelector, " li", shadowSelector, " {padding-right: 30px;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-right: 1rem !important;margin-bottom: 0.5rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-left: 1rem !important;margin-bottom: 0.5rem !important;}}@media only screen and (min-width : 1200px) {.button-style", shadowSelector, " {width: 30%;}.left-div-form", shadowSelector, " {margin: 40px 0 50px;}.w-max-content", shadowSelector, " {width: max-content;}}@media only screen and (min-width : 1440px) {.button-style", shadowSelector, " {width: 30%;}.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 9.5em 0em !important;}.left-div-form", shadowSelector, " {margin: 40px 0 50px;}ul.navbar-nav", shadowSelector, " li", shadowSelector, " {padding: 0em 2em 0em 2em;}.nav-icon", shadowSelector, " {font-size: 32px;}}@media screen and (max-width : 1680px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 8.4em 0em !important;}}@media screen and (max-width : 1440px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 5.5em 0em !important;}}@media screen and (max-width : 1366px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 4.5em 0em !important;}}@media screen and (max-width : 1280px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 1em 0em !important;}}@media screen and (max-width : 768px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0px 28px 0px 28px !important;}.help-links", shadowSelector, " {text-align: center;}.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, "::after {content: '|';padding: 5px;color: #fff;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 35px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 25px;}}@media screen and (min-width : 769px) {.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 45px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .language-link-div.edd-mr-bottom", shadowSelector, " {margin-bottom: 26px;}}@media only screen and (width:768px) {.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, "::after {content: '';}}input", shadowSelector, "::-ms-reveal {display: none;}.message-header", shadowSelector, " {font-size: 28.8px;}.message-body", shadowSelector, " {line-height: 40px;letter-spacing: 0.3px;}.edd-input-error", shadowSelector, " {box-sizing: border-box;border: 2px solid var(--edd-danger-color) !important;}@media only screen and (width:768px) {", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 18px !important;}}", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 20px !important;--lwc-heightInput: 60px !important;--slds-c-input-radius-border: 15px !important;--slds-c-input-color-border: #888888 !important;--lwc-colorBorderError: var(--edd-danger-color) !important;}", useActualHostSelector ? ":host .selectQuestion-combo" : hostSelector + " .selectQuestion-combo", shadowSelector, " {--slds-c-input-shadow: unset !important;}.icon-bgcolor", shadowSelector, " {background-color: #daa520;}.iconspace", shadowSelector, " {padding-right: 5px;}.pt-30", shadowSelector, " {padding-top: 30px;}.ft-inherit", shadowSelector, " {font-size: inherit;line-height: inherit;letter-spacing: inherit;}h1", shadowSelector, " {font-size: 36px;line-height: 44px;letter-spacing: 0.3px;}.help-text", shadowSelector, ",.intro-text", shadowSelector, ",.help-text", shadowSelector, ">*", shadowSelector, ",.intro-text", shadowSelector, ">*", shadowSelector, " {font-size: 24px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ",.body-text", shadowSelector, ",.body-text", shadowSelector, ">*", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}button", shadowSelector, ",button", shadowSelector, " label", shadowSelector, " {font-size: 21px;line-height: 26px;letter-spacing: 0.7px;}.req-text", shadowSelector, ",.req-text", shadowSelector, " *", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}@media only screen and (max-width : 769px) {h1", shadowSelector, " {font-size: 32px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ", .help-text", shadowSelector, ", .intro-text", shadowSelector, ", .body-text", shadowSelector, ", .help-text", shadowSelector, ">*", shadowSelector, ", .intro-text", shadowSelector, ">*", shadowSelector, ", .body-text", shadowSelector, ">*", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.1px;}.edd-grp-btn-bottom", shadowSelector, " {margin-bottom: 1rem;}}.form-control-label", shadowSelector, " {line-height: 30px;}.text-danger", shadowSelector, " {color: #D24532 !important;line-height: 24px;}.skip-link", shadowSelector, " {position: absolute;top: -2px;z-index: 9999;font-size: 15px;margin-left: 10px;background: #fffbfb;border-bottom-right-radius: 5px;padding: 0 8px;left: 50% !important;transform: translate(-50%, -100%);clip: unset;border-bottom-left-radius: 5px;}.skip-link:focus", shadowSelector, " {transform: translate(-50%, 0%);}.skip-link:hover", shadowSelector, " {color: var(--edd-default-font-color);text-decoration: underline !important;}h1:focus-visible", shadowSelector, " {outline: unset;}.main-content", shadowSelector, ' {min-height: unset;}[type="checkbox"]:not(:checked)', shadowSelector, ',[type="checkbox"]:checked', shadowSelector, ' {position: absolute;left: -9999px;}[type="checkbox"]:not(:checked)', shadowSelector, "+label", shadowSelector, ',[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, ' {display: inline-block;margin-left: 0.5rem;}[type="checkbox"]:not(:checked)', shadowSelector, "+label", shadowSelector, ':before,[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, `:before {content: '';position: absolute;left: 0px;top: 7px;width: 25px;height: 25px;border: 2px solid #888888;background: #ffffff;border-radius: 2px;box-shadow: inset 0 1px 3px rgba(0, 0, 0, .1);}[type="checkbox"]:not(:checked)`, shadowSelector, "+label", shadowSelector, ':after,[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, `:after {content: '';position: absolute;top: 9px;left: 8px;font-size: 20px;line-height: 1.2;color: #0070D2;transition: all .2s;font-weight: bold;transform: rotate(45deg) !important;height: 15px;width: 9px;border-bottom: 4px solid #0070D2;border-right: 4px solid #0070D2;}[type="checkbox"]:not(:checked)`, shadowSelector, "+label", shadowSelector, ':after {opacity: 0;transform: scale(0);}[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, ':after {opacity: 1;transform: scale(1);}[type="checkbox"]:disabled:not(:checked)', shadowSelector, "+label", shadowSelector, ':before,[type="checkbox"]:disabled:checked', shadowSelector, "+label", shadowSelector, ':before {box-shadow: none;border-color: #888888;background-color: #dddddd;}[type="checkbox"]:disabled:checked', shadowSelector, "+label", shadowSelector, ':after {color: #999999;}[type="checkbox"]:disabled', shadowSelector, "+label", shadowSelector, " {color: #aaaaaa;}.noBottomMargin", shadowSelector, " {margin-bottom: 0 !important;}.button-width", shadowSelector, " {width: 100% !important;}@media only screen and (min-width : 1200px) {.button-width", shadowSelector, " {width: 30% !important;}}.absolute-full", shadowSelector, " {position: absolute;width: 100%;}"].join("");
  }
  var mfaChallengeFactorType_default = [stylesheet17];

  // myedd-app/modules/lightning/spinner/spinner.css
  var spinner_default = void 0;

  // myedd-app/modules/lightning/spinner/spinner.html
  var $fragment116 = parseFragment`<span class="slds-assistive-text${0}"${2}>${"t1"}</span>`;
  var $fragment212 = parseFragment`<div class="slds-spinner__dot-a${0}"${2}></div>`;
  var $fragment38 = parseFragment`<div class="slds-spinner__dot-b${0}"${2}></div>`;
  var stc015 = {
    "role": "status"
  };
  function tmpl19($api, $cmp, $slotset, $ctx) {
    const { ncls: api_normalize_class_name, d: api_dynamic_text, sp: api_static_part, st: api_static_fragment, h: api_element } = $api;
    return [api_element("div", {
      className: api_normalize_class_name($cmp.computedClass),
      attrs: stc015,
      key: 0
    }, [$cmp.validAlternativeText ? api_static_fragment($fragment116, 2, [api_static_part(1, null, api_dynamic_text($cmp.alternativeText))]) : null, api_static_fragment($fragment212, 4), api_static_fragment($fragment38, 6)])];
  }
  var spinner_default2 = registerTemplate(tmpl19);
  tmpl19.stylesheets = [];
  tmpl19.stylesheetToken = "lwc-47dd688sbro";
  if (spinner_default) {
    tmpl19.stylesheets.push.apply(tmpl19.stylesheets, spinner_default);
  }
  if (empty_scoped_default) {
    tmpl19.stylesheets.push.apply(tmpl19.stylesheets, empty_scoped_default);
  }
  freezeTemplate(tmpl19);

  // myedd-app/modules/lightning/spinner/spinner.js
  var SIZES = ["xx-small", "x-small", "small", "medium", "large"];
  var VARIANTS = ["base", "brand", "inverse"];
  var pick = (value, allowed, fallback) => allowed.includes(value) ? value : fallback;
  var Spinner = class extends LightningElement {
    constructor(...args) {
      super(...args);
      this.alternativeText = void 0;
      this.size = "medium";
      this.variant = void 0;
    }
    connectedCallback() {
      this.classList.add("slds-spinner_container");
      this.template.addEventListener("mousewheel", this.stopScrolling);
      this.template.addEventListener("touchmove", this.stopScrolling);
    }
    get computedClass() {
      const variant = pick(this.variant, VARIANTS, "base");
      const classes = ["slds-spinner"];
      if (variant !== "base") classes.push("slds-spinner_" + variant);
      classes.push("slds-spinner_" + pick(this.size, SIZES, "medium"));
      return classes.join(" ");
    }
    get validAlternativeText() {
      return typeof this.alternativeText === "string" && this.alternativeText.trim().length > 0;
    }
    stopScrolling(event) {
      event.preventDefault();
    }
    /*LWC compiler v9.7.1*/
  };
  registerDecorators(Spinner, {
    publicProps: {
      alternativeText: {
        config: 0
      },
      size: {
        config: 0
      },
      variant: {
        config: 0
      }
    }
  });
  var __lwc_component_class_internal19 = registerComponent(Spinner, {
    tmpl: spinner_default2,
    sel: "lightning-spinner",
    apiVersion: 66
  });
  var spinner_default3 = __lwc_component_class_internal19;

  // myedd-app/modules/c/mfaChallengeFactorType/mfaChallengeFactorType.html
  var $fragment117 = parseFragment`<h1 class="edd-mr-bottom comp-header${0}" data-id="skip-content"${2}>${"t1"}</h1>`;
  var $fragment213 = parseFragment`<p class="intro-text edd-mr-bottom${0}"${2}>${"t1"}</p>`;
  var $fragment39 = parseFragment`<h1 class="edd-mr-bottom comp-header${0}" data-id="skip-content"${2}>${"t1"}</h1>`;
  var $fragment46 = parseFragment`<p class="intro-text edd-mr-bottom${0}"${2}>${"t1"}</p>`;
  var $fragment56 = parseFragment`<h1 class="edd-mr-bottom comp-header${0}" data-id="skip-content"${2}>${"t1"}</h1>`;
  var $fragment66 = parseFragment`<p class="intro-text edd-mr-bottom${0}"${2}>${"t1"}</p>`;
  var $fragment75 = parseFragment`<button class="edd-btn edd-mr-bottom edd-btn-primary${0}"${2}><div class="d-flex align-items-center justify-content-center${0}"${2}><i class="ca-gov-icon-phone edd-icon edd-icon${0}"${2}></i>  <label${3}>${"t5"}</label></div></button>`;
  var $fragment84 = parseFragment`<div${3}><button class="edd-btn edd-mr-bottom edd-btn-primary${0}"${2}><div class="d-flex align-items-center justify-content-center${0}"${2}><i class="ca-gov-icon-email edd-icon${0}"${2}></i>  <label${3}>${"t6"}</label></div></button></div>`;
  var $fragment93 = parseFragment`<button class="edd-btn edd-mr-bottom edd-btn-primary${0}"${2}><div class="d-flex align-items-center justify-content-center${0}"${2}><i class="ca-gov-icon-chat edd-icon${0}"${2}></i>  <label${3}>${"t5"}</label></div></button>`;
  var $fragment103 = parseFragment`<a href="javascript:void(0)" class="body-text${0}"${2}>${"t1"}</a>`;
  var stc016 = {
    classMap: {
      "container": true
    },
    key: 0
  };
  var stc114 = {
    classMap: {
      "absolute-full": true
    },
    props: {
      "variant": "brand",
      "alternativeText": "Loading...",
      "size": "medium"
    },
    key: 1
  };
  var stc28 = {
    classMap: {
      "edd-form-information": true
    },
    key: 2
  };
  var stc38 = {
    classMap: {
      "edd-form-information": true
    },
    key: 15
  };
  var stc48 = {
    classMap: {
      "edd-form-information": true
    },
    key: 22
  };
  var stc57 = {
    classMap: {
      "edd-mr-bottom": true
    },
    key: 23
  };
  function tmpl20($api, $cmp, $slotset, $ctx) {
    const { c: api_custom_element, h: api_element, d: api_dynamic_text, sp: api_static_part, st: api_static_fragment, b: api_bind } = $api;
    const { _m0, _m1, _m2, _m3, _m4, _m5, _m6 } = $ctx;
    return [$cmp.showSpinner ? api_element("div", stc016, [api_custom_element("lightning-spinner", spinner_default3, stc114)]) : null, !$cmp.showSpinner ? api_element("div", stc28, [$cmp.isSMSFactor ? api_static_fragment($fragment117, 4, [api_static_part(1, null, api_dynamic_text($cmp.label.Protect_Your_Account))]) : null, $cmp.isSMSFactor ? api_static_fragment($fragment213, 6, [api_static_part(1, null, api_dynamic_text($cmp.label.Protect_Factor_Subtitle))]) : null, $cmp.isVoiceFactor ? api_static_fragment($fragment39, 8, [api_static_part(1, null, api_dynamic_text($cmp.label.Protect_Your_Account))]) : null, $cmp.isVoiceFactor ? api_static_fragment($fragment46, 10, [api_static_part(1, null, api_dynamic_text($cmp.label.Protect_VoiceFactor_Subtitle))]) : null, $cmp.isEmailFactor ? api_static_fragment($fragment56, 12, [api_static_part(1, null, api_dynamic_text($cmp.label.Protect_Your_Account))]) : null, $cmp.isEmailFactor ? api_static_fragment($fragment66, 14, [api_static_part(1, null, api_dynamic_text($cmp.label.Protect_EmailFactor_Subtitle))]) : null]) : null, !$cmp.showSpinner ? api_element("div", stc38, [$cmp.isVoiceFactor ? api_static_fragment($fragment75, 17, [api_static_part(0, {
      on: _m1 || ($ctx._m1 = {
        "click": api_bind($cmp.handleAllFactors)
      })
    }, null), api_static_part(5, null, api_dynamic_text($cmp.label.Protect_voice_call_button))]) : null, $cmp.isEmailFactor ? api_static_fragment($fragment84, 19, [api_static_part(1, {
      on: _m2 || ($ctx._m2 = {
        "click": api_bind($cmp.handleAllFactors)
      })
    }, null), api_static_part(6, null, api_dynamic_text($cmp.label.Protect_Email_Button))]) : null, $cmp.isSMSFactor ? api_static_fragment($fragment93, 21, [api_static_part(0, {
      on: _m4 || ($ctx._m4 = {
        "click": api_bind($cmp.handleAllFactors)
      })
    }, null), api_static_part(5, null, api_dynamic_text($cmp.label.Protect_Factor_Text))]) : null]) : null, !$cmp.showSpinner ? api_element("div", stc48, [api_element("div", stc57, [$cmp.isVoiceOrSMSFactor ? api_static_fragment($fragment103, 25, [api_static_part(0, {
      on: _m6 || ($ctx._m6 = {
        "click": api_bind($cmp.handleEmailFactors)
      })
    }, null), api_static_part(1, null, api_dynamic_text($cmp.label.Protect_Factor_Email))]) : null])]) : null];
  }
  var mfaChallengeFactorType_default2 = registerTemplate(tmpl20);
  tmpl20.stylesheets = [];
  tmpl20.stylesheetToken = "lwc-2o1l4ajec6p";
  if (mfaChallengeFactorType_default) {
    tmpl20.stylesheets.push.apply(tmpl20.stylesheets, mfaChallengeFactorType_default);
  }
  if (empty_scoped_default) {
    tmpl20.stylesheets.push.apply(tmpl20.stylesheets, empty_scoped_default);
  }
  freezeTemplate(tmpl20);

  // myedd-app/modules/c/mfaChallengeFactorType/mfaChallengeFactorType.js
  var MfaChallengeFactorType = class extends LightningElement {
    constructor(...args) {
      super(...args);
      this.userId = void 0;
      this.decodedEmail = void 0;
      this.showSpinner = false;
      this.factor = void 0;
      this.activationToken = void 0;
      this.factorIdVerify = void 0;
      this.stateToken = void 0;
      this.factorType = void 0;
      this.factorId = void 0;
      this.cardType = void 0;
      this.factorChallengeDetail = {};
      this.languageChosen = void 0;
      this.label = {
        Protect_voice_call_button: labels_default.Protect_voice_call_button,
        Protect_Email_Button: labels_default.Protect_Email_Button,
        Protect_Factor_Text: labels_default.Protect_Factor_Text,
        Protect_EmailFactor_Subtitle: labels_default.Protect_EmailFactor_Subtitle,
        Protect_VoiceFactor_Subtitle: labels_default.Protect_VoiceFactor_Subtitle,
        Protect_Factor_Email: labels_default.Protect_Factor_Email,
        Protect_Factor_Subtitle: labels_default.Protect_Factor_Subtitle,
        Protect_Your_Account: labels_default.Protect_Your_Account,
        SessionTimeOutCheck: labels_default.SessionTimeOut
      };
      this.thirtySecondsErrorMessageFromOKTA = "Please wait 30 seconds before trying again";
      this.fiveSecondsErrorMessageFromOKTA = "Please wait 5 seconds before trying again";
    }
    get isEmailFactor() {
      return this.factor && this.factor === "email";
    }
    get isSMSFactor() {
      return this.factor && this.factor === "sms";
    }
    get isVoiceFactor() {
      return this.factor && this.factor === "call";
    }
    get isVoiceOrSMSFactor() {
      return this.factor && this.factor === "sms" || this.factor && this.factor === "call";
    }
    connectedCallback() {
      const params = new URL(location.href).searchParams;
      this.currentRecordId = params.get("userEmail");
      this.stateToken = params.get("stateToken");
      this.encodedEmailId = `${encodeURIComponent(this.currentRecordId)}`;
      window.localStorage.setItem("hashEmail", this.encodedEmailId);
      const language = params.get("language");
      this.languageChosen = language != null && language.length > 0 ? language : "en_US";
      if (this.encodedEmailId != null && this.encodedEmailId.length > 0) {
        this.showSpinner = true;
        findFactor({
          userId: this.encodedEmailId
        }).then((r) => {
          if (r) {
            if (r.enrolledFactorId && r.enrolledFactorId.length > 0) {
              this.factorId = r.enrolledFactorId;
              this.factor = r.enrolledFactorType;
              window.localStorage.setItem("enrolledFactor", r.enrolledFactorId);
            } else if (r.defaultFactorId && r.defaultFactorId.length > 0) {
              this.factorId = r.defaultFactorId;
              this.factor = r.defaultFactorType;
            }
          }
          this.showSpinner = false;
        }).catch(() => {
          this.cardType = "error";
          this.handleUnknowError();
          this.showSpinner = false;
        });
      }
    }
    renderedCallback() {
      const header = this.template.querySelector(".comp-header");
      if (header != null) document.title = header.innerHTML;
    }
    announce(detail) {
      this.dispatchEvent(new CustomEvent("factortype", {
        detail: {
          factor: detail.factorType,
          id: detail.factorId,
          factorChallenge: detail
        }
      }));
    }
    handleAllFactors() {
      window.localStorage.setItem("factorid", this.factorId);
      this.showSpinner = true;
      mfaChallenge({
        stateToken: this.stateToken,
        factorId: this.factorId
      }).then((r) => {
        if (r.status == "MFA_CHALLENGE") {
          this.factor = r.factorType;
          this.factorChallengeDetail = {
            ...r
          };
          window.localStorage.setItem("factor", this.factor);
          window.localStorage.setItem("factordetail", JSON.stringify(this.factorChallengeDetail));
          this.announce(this.factorChallengeDetail);
          window.sessionStorage.setItem("requestStartTime", /* @__PURE__ */ new Date());
        } else if (r.status.includes(this.label.SessionTimeOutCheck)) this.navigateToSessionTimeout();
        else if (r.status.includes(this.thirtySecondsErrorMessageFromOKTA) || r.status.includes(this.fiveSecondsErrorMessageFromOKTA)) {
          this.factorId = window.localStorage.getItem("factorid");
          this.factor = window.localStorage.getItem("factor");
          this.factorChallengeDetail = JSON.parse(window.localStorage.getItem("factordetail"));
          this.announce(this.factorChallengeDetail);
        } else this.handleUnknowError();
      }).catch(() => {
        this.cardType = "error";
        this.handleUnknowError();
        this.showSpinner = false;
      });
    }
    handleEmailFactors() {
      this.showSpinner = true;
      findFactor({
        userId: this.encodedEmailId
      }).then((found) => {
        if (found && found.defaultFactorId && found.defaultFactorId.length > 0) {
          this.factorId = found.defaultFactorId;
          this.factor = found.defaultFactorType;
          this.factorIdVerify = found.defaultFactorId;
        }
        window.localStorage.setItem("factorid", this.factorIdVerify);
        mfaChallenge({
          stateToken: this.stateToken,
          factorId: this.factorIdVerify
        }).then((r) => {
          if (r.status.includes(this.label.SessionTimeOutCheck)) this.navigateToSessionTimeout();
          else {
            this.factor = r.factorType;
            this.factorChallengeDetail = {
              ...r
            };
            window.localStorage.setItem("factor", this.factor);
            window.localStorage.setItem("factordetail", JSON.stringify(this.factorChallengeDetail));
            this.announce(this.factorChallengeDetail);
          }
        }).catch(() => {
          this.cardType = "error";
          this.showSpinner = false;
          this.handleUnknowError();
        });
      }).catch(() => {
        this.cardType = "error";
        this.handleUnknowError();
        this.showSpinner = false;
      });
    }
    handleUnknowError() {
      openSitePage("/s/unknown-error?language=" + this.languageChosen);
    }
    navigateToSessionTimeout() {
      openSitePage("/s/scpsessiontimeout?language=" + this.languageChosen);
    }
    focusHeader() {
      const header = this.template.querySelector('h1[data-id="skip-content"]');
      if (header !== null) header.focus();
    }
    /*LWC compiler v9.7.1*/
  };
  registerDecorators(MfaChallengeFactorType, {
    publicProps: {
      userId: {
        config: 0
      },
      decodedEmail: {
        config: 0
      },
      showSpinner: {
        config: 0
      }
    },
    publicMethods: ["focusHeader"],
    fields: ["factor", "activationToken", "factorIdVerify", "stateToken", "factorType", "factorId", "cardType", "factorChallengeDetail", "languageChosen", "label", "thirtySecondsErrorMessageFromOKTA", "fiveSecondsErrorMessageFromOKTA"]
  });
  var __lwc_component_class_internal20 = registerComponent(MfaChallengeFactorType, {
    tmpl: mfaChallengeFactorType_default2,
    sel: "c-mfa-challenge-factor-type",
    apiVersion: 66
  });
  var mfaChallengeFactorType_default3 = __lwc_component_class_internal20;

  // myedd-app/modules/c/mfaFactorChallenge/mfaFactorChallenge.css
  function stylesheet18(token, useActualHostSelector, useNativeDirPseudoclass) {
    var shadowSelector = token ? "[" + token + "]" : "";
    var hostSelector = token ? "[" + token + "-host]" : "";
    var suffixToken = token ? "-" + token : "";
    return [useActualHostSelector ? ":host {" : hostSelector + " {", "--edd-primary-color: #046B99;--edd-default-font-color: #333333;--edd-primary-font-color: #FFFFFF;--edd-default-font-size: 20px;--edd-default-font-family: 'Public Sans', sans-serif;--edd-danger-color: #D24532;--edd-input-focus-color: #9746FF;--edd-secondary-button-color: #555555;--edd-understated-color: #E1F2F7;--edd-success-color: #16872E;--edd-warning-color: #FDB81E;--edd-btn-default-border-color: #555555;--edd-hover-color: #B55E00;--edd-secondary-font-family: 'Bree Serif', sans-serif;--edd-default-letter-spacing: 0.3px;--edd-default-line-height: 30px;--edd-default-line-height-mobile: 30px;}*", shadowSelector, " {font-family: var(--edd-default-font-family);font-size: var(--edd-default-font-size);color: var(--edd-default-font-color);line-height: var(--edd-default-line-height);letter-spacing: var(--edd-default-letter-spacing);}.container-fluid", shadowSelector, " {background-color: #ffffff;}.edd-form-information", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .edd-mr-bottom-header", shadowSelector, " {margin-bottom: 30px;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 45px;}.edd-mr-top-bottom", shadowSelector, " {margin-top: 30px !important;margin-bottom: 30px !important;}h1", shadowSelector, ",h2", shadowSelector, ",h3", shadowSelector, ",h4", shadowSelector, ",h5", shadowSelector, ",h6", shadowSelector, ",button", shadowSelector, ",button", shadowSelector, " label", shadowSelector, " {font-family: var(--edd-secondary-font-family);}button", shadowSelector, " label", shadowSelector, " {color: var(--edd-primary-font-color);font-weight: normal;}a", shadowSelector, " {color: var(--edd-primary-color);background-image: -webkit-linear-gradient(right, var(--edd-primary-color) 50%, transparent 50%);background-image: -moz-linear-gradient(right, var(--edd-primary-color) 50%, transparent 50%);background-image: linear-gradient(to right, var(--edd-primary-color) 50%, transparent 50%);background-repeat: repeat-x;background-size: 2px 1px;background-position: center bottom 4%;background-origin: padding-box;text-decoration: none !important;}.form-select", shadowSelector, " {background-image: url('/sfsites/c/resource/ca_icons/caret-down-solid.svg') !important;}.white-background", shadowSelector, " {background-color: #fff;}.white-text", shadowSelector, " {color: #fff;}.edd-required", shadowSelector, " {color: var(--edd-danger-color);font-weight: bold;font-size: 20px;line-height: unset;}.form-group", shadowSelector, " {margin-bottom: unset;}.left-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0 0 28px;}.center-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0 0 20px;}.edd-form", shadowSelector, " .edd-link-bottom", shadowSelector, " {padding: 0 0 35px;}.edd-body", shadowSelector, " {min-height: 600px;}.required-label", shadowSelector, " {color: var(--edd-danger-color) !important;font-weight: bold;}.slds-form-element__help", shadowSelector, ",.slds-form-element__helper", shadowSelector, " {--bs-text-opacity: 1;color: rgba(var(--bs-danger-rgb), var(--bs-text-opacity)) !important;font-family: var(--edd-default-font-family) !important;font-size: var(--edd-default-font-size) !important;}input:not([type='checkbox'], [type='radio'])", shadowSelector, ",select", shadowSelector, " {height: 60px;border-radius: 15px;border-color: #888888;border: 1px solid #888888;margin-bottom: 8px;margin-top: 8px;}.form-control:focus", shadowSelector, ",.form-select:focus", shadowSelector, " {box-shadow: unset !important;}input:focus", shadowSelector, ",.edd-input:focus", shadowSelector, " {border: 2px solid #9746FF;outline: unset !important;}.edd-btn:focus", shadowSelector, " {}.edd-password-toggle", shadowSelector, " {float: right;font-size: 20px;cursor: pointer;display: flex;align-items: center;justify-content: unset;position: relative;width: 79px;color: #006892;line-height: 18px;}.ca-gov-icon-eye", shadowSelector, ':before {content: "\\e91f";color: #006892;font-size: 30px;line-height: 45px;}.ca-gov-icon-eye-slash', shadowSelector, " {color: #006892;font-size: 30px;}.card-default", shadowSelector, " {background-color: var(--edd-default-color);}.card-understated", shadowSelector, " {background-color: var(--edd-understated-color);}.card-error", shadowSelector, " {background-color: var(--edd-danger-color);color: white !important;}.card-success", shadowSelector, " {background-color: var(--edd-success-color);color: white !important;}.card-primary", shadowSelector, " {background-color: var(--edd-primary-color);color: white !important;}.card-warning", shadowSelector, " {background-color: var(--edd-warning-color);color: #333333 !important;}.card-understated2", shadowSelector, " {background-color: var(--edd-understated-color);}.card-style", shadowSelector, " {min-height: 2.625rem;font-size: 16px;padding-top: 0.5em;}.card-body", shadowSelector, " {font-size: 16px;}.card-default-border", shadowSelector, " {border-color: var(--edd-default-color);}.card-understated-border", shadowSelector, " {border-color: var(--edd-understated-color);}.card-error-border", shadowSelector, " {border-color: var(--edd-danger-color);}.card-success-border", shadowSelector, " {border-color: var(--edd-success-color);}.card-primary-border", shadowSelector, " {border-color: #17A2B8;}.card-warning-border", shadowSelector, " {border-color: var(--edd-warning-color);}.card-understated2-border", shadowSelector, " {border-color: var(--edd-understated-color);}.padding-after-icon", shadowSelector, " {padding-right: 0.5rem;}.edd-btn", shadowSelector, " {border-radius: 15px;min-height: 60px;padding: 15px 22px;}.edd-btn", shadowSelector, ",.edd-btn-large", shadowSelector, " {width: 100%;font-size: 21px;}.btn:focus", shadowSelector, " {border: none;}.edd-btn-primary", shadowSelector, " {color: var(--edd-primary-font-color);background-color: var(--edd-primary-color);border: 1px solid var(--edd-primary-color);}.edd-btn-primary:hover", shadowSelector, " {color: #fff;background-color: #035376;border: 1px solid #035376;}.edd-btn-secondary", shadowSelector, " {color: var(--edd-secondary-button-color);background-color: whitesmoke;border: 1px solid var(--edd-secondary-button-color);}.edd-btn-secondary:hover", shadowSelector, " {color: #02374e;background-color: #fff;border: 1px solid#000;}button", shadowSelector, " .edd-icon", shadowSelector, " {color: #ffff;font-size: 30px !important;padding-right: 13px;}.valid", shadowSelector, ",.valid", shadowSelector, " i", shadowSelector, ",.valid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-success-color);}.invalid", shadowSelector, ",.invalid", shadowSelector, " i", shadowSelector, ",.invalid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-danger-color);}@media only screen and (min-width : 300px) {.left-div-form", shadowSelector, " {margin: 31px 0 50px;}.bottom-footer", shadowSelector, " {text-align: center;}}@media only screen and (max-width : 400px) {.edd-btn", shadowSelector, " label", shadowSelector, " {word-break: break-word;}}@media only screen and (min-width : 768px) {.left-div-form", shadowSelector, " {margin: 42px 0 50px;}.edd-btn", shadowSelector, " {min-width: 8.125rem;width: auto;}.edd-btn-large", shadowSelector, " {min-height: 44px;height: auto;min-width: 220px;width: auto;}.bottom-footer", shadowSelector, " {text-align: start;}.help-links", shadowSelector, " li", shadowSelector, " {padding-right: 30px;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-right: 1rem !important;margin-bottom: 0.5rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-left: 1rem !important;margin-bottom: 0.5rem !important;}}@media only screen and (min-width : 1200px) {.button-style", shadowSelector, " {width: 30%;}.left-div-form", shadowSelector, " {margin: 40px 0 50px;}.w-max-content", shadowSelector, " {width: max-content;}}@media only screen and (min-width : 1440px) {.button-style", shadowSelector, " {width: 30%;}.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 9.5em 0em !important;}.left-div-form", shadowSelector, " {margin: 40px 0 50px;}ul.navbar-nav", shadowSelector, " li", shadowSelector, " {padding: 0em 2em 0em 2em;}.nav-icon", shadowSelector, " {font-size: 32px;}}@media screen and (max-width : 1680px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 8.4em 0em !important;}}@media screen and (max-width : 1440px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 5.5em 0em !important;}}@media screen and (max-width : 1366px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 4.5em 0em !important;}}@media screen and (max-width : 1280px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 1em 0em !important;}}@media screen and (max-width : 768px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0px 28px 0px 28px !important;}.help-links", shadowSelector, " {text-align: center;}.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, "::after {content: '|';padding: 5px;color: #fff;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 35px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 25px;}}@media screen and (min-width : 769px) {.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 45px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .language-link-div.edd-mr-bottom", shadowSelector, " {margin-bottom: 26px;}}@media only screen and (width:768px) {.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, "::after {content: '';}}input", shadowSelector, "::-ms-reveal {display: none;}.message-header", shadowSelector, " {font-size: 28.8px;}.message-body", shadowSelector, " {line-height: 40px;letter-spacing: 0.3px;}.edd-input-error", shadowSelector, " {box-sizing: border-box;border: 2px solid var(--edd-danger-color) !important;}@media only screen and (width:768px) {", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 18px !important;}}", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 20px !important;--lwc-heightInput: 60px !important;--slds-c-input-radius-border: 15px !important;--slds-c-input-color-border: #888888 !important;--lwc-colorBorderError: var(--edd-danger-color) !important;}", useActualHostSelector ? ":host .selectQuestion-combo" : hostSelector + " .selectQuestion-combo", shadowSelector, " {--slds-c-input-shadow: unset !important;}.icon-bgcolor", shadowSelector, " {background-color: #daa520;}.iconspace", shadowSelector, " {padding-right: 5px;}.pt-30", shadowSelector, " {padding-top: 30px;}.ft-inherit", shadowSelector, " {font-size: inherit;line-height: inherit;letter-spacing: inherit;}h1", shadowSelector, " {font-size: 36px;line-height: 44px;letter-spacing: 0.3px;}.help-text", shadowSelector, ",.intro-text", shadowSelector, ",.help-text", shadowSelector, ">*", shadowSelector, ",.intro-text", shadowSelector, ">*", shadowSelector, " {font-size: 24px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ",.body-text", shadowSelector, ",.body-text", shadowSelector, ">*", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}button", shadowSelector, ",button", shadowSelector, " label", shadowSelector, " {font-size: 21px;line-height: 26px;letter-spacing: 0.7px;}.req-text", shadowSelector, ",.req-text", shadowSelector, " *", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}@media only screen and (max-width : 769px) {h1", shadowSelector, " {font-size: 32px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ", .help-text", shadowSelector, ", .intro-text", shadowSelector, ", .body-text", shadowSelector, ", .help-text", shadowSelector, ">*", shadowSelector, ", .intro-text", shadowSelector, ">*", shadowSelector, ", .body-text", shadowSelector, ">*", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.1px;}.edd-grp-btn-bottom", shadowSelector, " {margin-bottom: 1rem;}}.form-control-label", shadowSelector, " {line-height: 30px;}.text-danger", shadowSelector, " {color: #D24532 !important;line-height: 24px;}.skip-link", shadowSelector, " {position: absolute;top: -2px;z-index: 9999;font-size: 15px;margin-left: 10px;background: #fffbfb;border-bottom-right-radius: 5px;padding: 0 8px;left: 50% !important;transform: translate(-50%, -100%);clip: unset;border-bottom-left-radius: 5px;}.skip-link:focus", shadowSelector, " {transform: translate(-50%, 0%);}.skip-link:hover", shadowSelector, " {color: var(--edd-default-font-color);text-decoration: underline !important;}h1:focus-visible", shadowSelector, " {outline: unset;}.main-content", shadowSelector, ' {min-height: unset;}[type="checkbox"]:not(:checked)', shadowSelector, ',[type="checkbox"]:checked', shadowSelector, ' {position: absolute;left: -9999px;}[type="checkbox"]:not(:checked)', shadowSelector, "+label", shadowSelector, ',[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, ' {display: inline-block;margin-left: 0.5rem;}[type="checkbox"]:not(:checked)', shadowSelector, "+label", shadowSelector, ':before,[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, `:before {content: '';position: absolute;left: 0px;top: 7px;width: 25px;height: 25px;border: 2px solid #888888;background: #ffffff;border-radius: 2px;box-shadow: inset 0 1px 3px rgba(0, 0, 0, .1);}[type="checkbox"]:not(:checked)`, shadowSelector, "+label", shadowSelector, ':after,[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, `:after {content: '';position: absolute;top: 9px;left: 8px;font-size: 20px;line-height: 1.2;color: #0070D2;transition: all .2s;font-weight: bold;transform: rotate(45deg) !important;height: 15px;width: 9px;border-bottom: 4px solid #0070D2;border-right: 4px solid #0070D2;}[type="checkbox"]:not(:checked)`, shadowSelector, "+label", shadowSelector, ':after {opacity: 0;transform: scale(0);}[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, ':after {opacity: 1;transform: scale(1);}[type="checkbox"]:disabled:not(:checked)', shadowSelector, "+label", shadowSelector, ':before,[type="checkbox"]:disabled:checked', shadowSelector, "+label", shadowSelector, ':before {box-shadow: none;border-color: #888888;background-color: #dddddd;}[type="checkbox"]:disabled:checked', shadowSelector, "+label", shadowSelector, ':after {color: #999999;}[type="checkbox"]:disabled', shadowSelector, "+label", shadowSelector, " {color: #aaaaaa;}.noBottomMargin", shadowSelector, " {margin-bottom: 0 !important;}.button-width", shadowSelector, " {width: 100% !important;}@media only screen and (min-width : 1200px) {.button-width", shadowSelector, " {width: 30% !important;}}@media only screen and (min-width: 768px) {.edd-btn", shadowSelector, " {min-width: 159px !important;}}.container", shadowSelector, " {justify-content: center;text-align: center;}.absolute-full", shadowSelector, " {position: absolute;width: 100%;}"].join("");
  }
  var mfaFactorChallenge_default = [stylesheet18];

  // myedd-app/modules/c/passcode/passcode.css
  function stylesheet19(token, useActualHostSelector, useNativeDirPseudoclass) {
    var shadowSelector = token ? "[" + token + "]" : "";
    var hostSelector = token ? "[" + token + "-host]" : "";
    var suffixToken = token ? "-" + token : "";
    return [useActualHostSelector ? ":host {" : hostSelector + " {", "--edd-primary-color: #046B99;--edd-default-font-color: #333333;--edd-primary-font-color: #FFFFFF;--edd-default-font-size: 20px;--edd-default-font-family: 'Public Sans', sans-serif;--edd-danger-color: #D24532;--edd-input-focus-color: #9746FF;--edd-secondary-button-color: #555555;--edd-understated-color: #E1F2F7;--edd-success-color: #16872E;--edd-warning-color: #FDB81E;--edd-btn-default-border-color: #555555;--edd-hover-color: #B55E00;--edd-secondary-font-family: 'Bree Serif', sans-serif;--edd-default-letter-spacing: 0.3px;--edd-default-line-height: 30px;--edd-default-line-height-mobile: 30px;}*", shadowSelector, " {font-family: var(--edd-default-font-family);font-size: var(--edd-default-font-size);color: var(--edd-default-font-color);line-height: var(--edd-default-line-height);letter-spacing: var(--edd-default-letter-spacing);}.container-fluid", shadowSelector, " {background-color: #ffffff;}.edd-form-information", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .edd-mr-bottom-header", shadowSelector, " {margin-bottom: 30px;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 45px;}.edd-mr-top-bottom", shadowSelector, " {margin-top: 30px !important;margin-bottom: 30px !important;}h1", shadowSelector, ",h2", shadowSelector, ",h3", shadowSelector, ",h4", shadowSelector, ",h5", shadowSelector, ",h6", shadowSelector, ",button", shadowSelector, ",button", shadowSelector, " label", shadowSelector, " {font-family: var(--edd-secondary-font-family);}button", shadowSelector, " label", shadowSelector, " {color: var(--edd-primary-font-color);font-weight: normal;}a", shadowSelector, " {color: var(--edd-primary-color);background-image: -webkit-linear-gradient(right, var(--edd-primary-color) 50%, transparent 50%);background-image: -moz-linear-gradient(right, var(--edd-primary-color) 50%, transparent 50%);background-image: linear-gradient(to right, var(--edd-primary-color) 50%, transparent 50%);background-repeat: repeat-x;background-size: 2px 1px;background-position: center bottom 4%;background-origin: padding-box;text-decoration: none !important;}.form-select", shadowSelector, " {background-image: url('/sfsites/c/resource/ca_icons/caret-down-solid.svg') !important;}.white-background", shadowSelector, " {background-color: #fff;}.white-text", shadowSelector, " {color: #fff;}.edd-required", shadowSelector, " {color: var(--edd-danger-color);font-weight: bold;font-size: 20px;line-height: unset;}.form-group", shadowSelector, " {margin-bottom: unset;}.left-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0 0 28px;}.center-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0 0 20px;}.edd-form", shadowSelector, " .edd-link-bottom", shadowSelector, " {padding: 0 0 35px;}.edd-body", shadowSelector, " {min-height: 600px;}.required-label", shadowSelector, " {color: var(--edd-danger-color) !important;font-weight: bold;}.slds-form-element__help", shadowSelector, ",.slds-form-element__helper", shadowSelector, " {--bs-text-opacity: 1;color: rgba(var(--bs-danger-rgb), var(--bs-text-opacity)) !important;font-family: var(--edd-default-font-family) !important;font-size: var(--edd-default-font-size) !important;}input:not([type='checkbox'], [type='radio'])", shadowSelector, ",select", shadowSelector, " {height: 60px;border-radius: 15px;border-color: #888888;border: 1px solid #888888;margin-bottom: 8px;margin-top: 8px;}.form-control:focus", shadowSelector, ",.form-select:focus", shadowSelector, " {box-shadow: unset !important;}input:focus", shadowSelector, ",.edd-input:focus", shadowSelector, " {border: 2px solid #9746FF;outline: unset !important;}.edd-btn:focus", shadowSelector, " {}.edd-password-toggle", shadowSelector, " {float: right;font-size: 20px;cursor: pointer;display: flex;align-items: center;justify-content: unset;position: relative;width: 79px;color: #006892;line-height: 18px;}.ca-gov-icon-eye", shadowSelector, ':before {content: "\\e91f";color: #006892;font-size: 30px;line-height: 45px;}.ca-gov-icon-eye-slash', shadowSelector, " {color: #006892;font-size: 30px;}.card-default", shadowSelector, " {background-color: var(--edd-default-color);}.card-understated", shadowSelector, " {background-color: var(--edd-understated-color);}.card-error", shadowSelector, " {background-color: var(--edd-danger-color);color: white !important;}.card-success", shadowSelector, " {background-color: var(--edd-success-color);color: white !important;}.card-primary", shadowSelector, " {background-color: var(--edd-primary-color);color: white !important;}.card-warning", shadowSelector, " {background-color: var(--edd-warning-color);color: #333333 !important;}.card-understated2", shadowSelector, " {background-color: var(--edd-understated-color);}.card-style", shadowSelector, " {min-height: 2.625rem;font-size: 16px;padding-top: 0.5em;}.card-body", shadowSelector, " {font-size: 16px;}.card-default-border", shadowSelector, " {border-color: var(--edd-default-color);}.card-understated-border", shadowSelector, " {border-color: var(--edd-understated-color);}.card-error-border", shadowSelector, " {border-color: var(--edd-danger-color);}.card-success-border", shadowSelector, " {border-color: var(--edd-success-color);}.card-primary-border", shadowSelector, " {border-color: #17A2B8;}.card-warning-border", shadowSelector, " {border-color: var(--edd-warning-color);}.card-understated2-border", shadowSelector, " {border-color: var(--edd-understated-color);}.padding-after-icon", shadowSelector, " {padding-right: 0.5rem;}.edd-btn", shadowSelector, " {border-radius: 15px;min-height: 60px;padding: 15px 22px;}.edd-btn", shadowSelector, ",.edd-btn-large", shadowSelector, " {width: 100%;font-size: 21px;}.btn:focus", shadowSelector, " {border: none;}.edd-btn-primary", shadowSelector, " {color: var(--edd-primary-font-color);background-color: var(--edd-primary-color);border: 1px solid var(--edd-primary-color);}.edd-btn-primary:hover", shadowSelector, " {color: #fff;background-color: #035376;border: 1px solid #035376;}.edd-btn-secondary", shadowSelector, " {color: var(--edd-secondary-button-color);background-color: whitesmoke;border: 1px solid var(--edd-secondary-button-color);}.edd-btn-secondary:hover", shadowSelector, " {color: #02374e;background-color: #fff;border: 1px solid#000;}button", shadowSelector, " .edd-icon", shadowSelector, " {color: #ffff;font-size: 30px !important;padding-right: 13px;}.valid", shadowSelector, ",.valid", shadowSelector, " i", shadowSelector, ",.valid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-success-color);}.invalid", shadowSelector, ",.invalid", shadowSelector, " i", shadowSelector, ",.invalid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-danger-color);}@media only screen and (min-width : 300px) {.left-div-form", shadowSelector, " {margin: 31px 0 50px;}.bottom-footer", shadowSelector, " {text-align: center;}}@media only screen and (max-width : 400px) {.edd-btn", shadowSelector, " label", shadowSelector, " {word-break: break-word;}}@media only screen and (min-width : 768px) {.left-div-form", shadowSelector, " {margin: 42px 0 50px;}.edd-btn", shadowSelector, " {min-width: 8.125rem;width: auto;}.edd-btn-large", shadowSelector, " {min-height: 44px;height: auto;min-width: 220px;width: auto;}.bottom-footer", shadowSelector, " {text-align: start;}.help-links", shadowSelector, " li", shadowSelector, " {padding-right: 30px;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-right: 1rem !important;margin-bottom: 0.5rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-left: 1rem !important;margin-bottom: 0.5rem !important;}}@media only screen and (min-width : 1200px) {.button-style", shadowSelector, " {width: 30%;}.left-div-form", shadowSelector, " {margin: 40px 0 50px;}.w-max-content", shadowSelector, " {width: max-content;}}@media only screen and (min-width : 1440px) {.button-style", shadowSelector, " {width: 30%;}.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 9.5em 0em !important;}.left-div-form", shadowSelector, " {margin: 40px 0 50px;}ul.navbar-nav", shadowSelector, " li", shadowSelector, " {padding: 0em 2em 0em 2em;}.nav-icon", shadowSelector, " {font-size: 32px;}}@media screen and (max-width : 1680px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 8.4em 0em !important;}}@media screen and (max-width : 1440px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 5.5em 0em !important;}}@media screen and (max-width : 1366px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 4.5em 0em !important;}}@media screen and (max-width : 1280px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 1em 0em !important;}}@media screen and (max-width : 768px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0px 28px 0px 28px !important;}.help-links", shadowSelector, " {text-align: center;}.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, "::after {content: '|';padding: 5px;color: #fff;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 35px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 25px;}}@media screen and (min-width : 769px) {.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 45px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .language-link-div.edd-mr-bottom", shadowSelector, " {margin-bottom: 26px;}}@media only screen and (width:768px) {.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, "::after {content: '';}}input", shadowSelector, "::-ms-reveal {display: none;}.message-header", shadowSelector, " {font-size: 28.8px;}.message-body", shadowSelector, " {line-height: 40px;letter-spacing: 0.3px;}.edd-input-error", shadowSelector, " {box-sizing: border-box;border: 2px solid var(--edd-danger-color) !important;}@media only screen and (width:768px) {", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 18px !important;}}", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 20px !important;--lwc-heightInput: 60px !important;--slds-c-input-radius-border: 15px !important;--slds-c-input-color-border: #888888 !important;--lwc-colorBorderError: var(--edd-danger-color) !important;}", useActualHostSelector ? ":host .selectQuestion-combo" : hostSelector + " .selectQuestion-combo", shadowSelector, " {--slds-c-input-shadow: unset !important;}.icon-bgcolor", shadowSelector, " {background-color: #daa520;}.iconspace", shadowSelector, " {padding-right: 5px;}.pt-30", shadowSelector, " {padding-top: 30px;}.ft-inherit", shadowSelector, " {font-size: inherit;line-height: inherit;letter-spacing: inherit;}h1", shadowSelector, " {font-size: 36px;line-height: 44px;letter-spacing: 0.3px;}.help-text", shadowSelector, ",.intro-text", shadowSelector, ",.help-text", shadowSelector, ">*", shadowSelector, ",.intro-text", shadowSelector, ">*", shadowSelector, " {font-size: 24px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ",.body-text", shadowSelector, ",.body-text", shadowSelector, ">*", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}button", shadowSelector, ",button", shadowSelector, " label", shadowSelector, " {font-size: 21px;line-height: 26px;letter-spacing: 0.7px;}.req-text", shadowSelector, ",.req-text", shadowSelector, " *", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}@media only screen and (max-width : 769px) {h1", shadowSelector, " {font-size: 32px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ", .help-text", shadowSelector, ", .intro-text", shadowSelector, ", .body-text", shadowSelector, ", .help-text", shadowSelector, ">*", shadowSelector, ", .intro-text", shadowSelector, ">*", shadowSelector, ", .body-text", shadowSelector, ">*", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.1px;}.edd-grp-btn-bottom", shadowSelector, " {margin-bottom: 1rem;}}.form-control-label", shadowSelector, " {line-height: 30px;}.text-danger", shadowSelector, " {color: #D24532 !important;line-height: 24px;}.skip-link", shadowSelector, " {position: absolute;top: -2px;z-index: 9999;font-size: 15px;margin-left: 10px;background: #fffbfb;border-bottom-right-radius: 5px;padding: 0 8px;left: 50% !important;transform: translate(-50%, -100%);clip: unset;border-bottom-left-radius: 5px;}.skip-link:focus", shadowSelector, " {transform: translate(-50%, 0%);}.skip-link:hover", shadowSelector, " {color: var(--edd-default-font-color);text-decoration: underline !important;}h1:focus-visible", shadowSelector, " {outline: unset;}.main-content", shadowSelector, ' {min-height: unset;}[type="checkbox"]:not(:checked)', shadowSelector, ',[type="checkbox"]:checked', shadowSelector, ' {position: absolute;left: -9999px;}[type="checkbox"]:not(:checked)', shadowSelector, "+label", shadowSelector, ',[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, ' {display: inline-block;margin-left: 0.5rem;}[type="checkbox"]:not(:checked)', shadowSelector, "+label", shadowSelector, ':before,[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, `:before {content: '';position: absolute;left: 0px;top: 7px;width: 25px;height: 25px;border: 2px solid #888888;background: #ffffff;border-radius: 2px;box-shadow: inset 0 1px 3px rgba(0, 0, 0, .1);}[type="checkbox"]:not(:checked)`, shadowSelector, "+label", shadowSelector, ':after,[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, `:after {content: '';position: absolute;top: 9px;left: 8px;font-size: 20px;line-height: 1.2;color: #0070D2;transition: all .2s;font-weight: bold;transform: rotate(45deg) !important;height: 15px;width: 9px;border-bottom: 4px solid #0070D2;border-right: 4px solid #0070D2;}[type="checkbox"]:not(:checked)`, shadowSelector, "+label", shadowSelector, ':after {opacity: 0;transform: scale(0);}[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, ':after {opacity: 1;transform: scale(1);}[type="checkbox"]:disabled:not(:checked)', shadowSelector, "+label", shadowSelector, ':before,[type="checkbox"]:disabled:checked', shadowSelector, "+label", shadowSelector, ':before {box-shadow: none;border-color: #888888;background-color: #dddddd;}[type="checkbox"]:disabled:checked', shadowSelector, "+label", shadowSelector, ':after {color: #999999;}[type="checkbox"]:disabled', shadowSelector, "+label", shadowSelector, " {color: #aaaaaa;}.noBottomMargin", shadowSelector, " {margin-bottom: 0 !important;}.pe-2", shadowSelector, " {padding-right: 0.5rem;}@media only screen and (min-width : 1200px) {.pe-2", shadowSelector, " {padding-right: 0.5rem;}}"].join("");
  }
  var passcode_default = [stylesheet19];

  // myedd-app/modules/c/passcode/passcode.html
  var $fragment118 = parseFragment`<h1 class="edd-mr-bottom comp-header${0}" data-id="skip-content"${2}>${"t1"}</h1>`;
  var $fragment214 = parseFragment`<p class="intro-text edd-mr-bottom${0}"${2}><b${3}>${"t2"}</b></p>`;
  var $fragment310 = parseFragment`<div class="req-text edd-mr-bottom${0}"${2}><span class="required-label edd-mr-bottom${0}"${2}>*</span>${"t3"}</div>`;
  var $fragment47 = parseFragment`<div class="form-group edd-mr-bottom${0}"${2}><label${"a1:for"} class="form-control-label${0}"${2}><span class="required-label${0}"${2}>*</span>${"t4"}</label><input${"a5:id"}${"a5:aria-describedby"} class="form-control edd-input validate${0}"${"a5:name"}${2}><p${"a6:id"} class="edd-alert-text text-danger d-none d-flex verificationcode-error${0}"${2}><span class="ca-gov-icon-warning-circle edd-required pe-2${0}"${2}></span>${"t8"}</p></div>`;
  var $fragment57 = parseFragment`<div class="edd-mr-bottom${0}"${2}><button data-type="submit" class="edd-btn edd-btn-primary${0}"${"a1:name"}${2}>${"t2"}</button></div>`;
  var $fragment67 = parseFragment`<span${3}><a href="javascript:void(0)" class="body-text${0}"${2}>${"t2"}</a></span>`;
  var $fragment76 = parseFragment`<span${3}><a href="javascript:void(0)" class="body-text${0}"${2}>${"t2"}</a></span>`;
  var stc017 = {
    classMap: {
      "edd-form-information": true
    },
    key: 0
  };
  var stc115 = {
    key: 3
  };
  var stc29 = {
    classMap: {
      "edd-form-information": true
    },
    key: 4
  };
  var stc39 = {
    classMap: {
      "edd-mr-bottom": true
    },
    key: 5
  };
  var stc49 = {
    classMap: {
      "edd-mr-bottom": true,
      "intro-text": true
    },
    key: 7
  };
  var stc58 = {
    classMap: {
      "edd-mr-bottom": true,
      "body-text": true
    },
    key: 17
  };
  var stc66 = {
    key: 18
  };
  var stc75 = {
    key: 20
  };
  var stc85 = {
    key: 23
  };
  function tmpl21($api, $cmp, $slotset, $ctx) {
    const { d: api_dynamic_text, sp: api_static_part, st: api_static_fragment, c: api_custom_element, h: api_element, t: api_text, gid: api_scoped_id, b: api_bind } = $api;
    const { _m0, _m1, _m2, _m3 } = $ctx;
    return [api_element("div", stc017, [api_static_fragment($fragment118, 2, [api_static_part(1, null, api_dynamic_text($cmp.title))]), $cmp.showCard ? api_element("div", stc115, [api_element("div", stc29, [api_element("div", stc39, [api_custom_element("c-card", card_default3, {
      props: {
        "type": $cmp.cardType,
        "header": $cmp.failedHeader,
        "body": $cmp.failedMsg,
        "enableAutoScroll": $cmp.booleanTrue
      },
      key: 6
    })])])]) : null, api_element("p", stc49, [$cmp.showPlainBodyMsg ? api_text(api_dynamic_text($cmp.bodyMsg)) : null, !$cmp.showPlainBodyMsg ? api_custom_element("lightning-formatted-rich-text", formattedRichText_default3, {
      props: {
        "value": $cmp.bodyMsg
      },
      key: 8
    }) : null]), $cmp.subBodyMsg ? api_static_fragment($fragment214, 10, [api_static_part(2, null, api_dynamic_text($cmp.subBodyMsg))]) : null, api_static_fragment($fragment310, 12, [api_static_part(3, null, api_dynamic_text($cmp.fieldRequired))]), api_static_fragment($fragment47, 14, [api_static_part(1, {
      attrs: {
        "for": api_scoped_id("passcodeInput")
      }
    }, null), api_static_part(4, null, api_dynamic_text($cmp.label)), api_static_part(5, {
      on: _m0 || ($ctx._m0 = {
        "keyup": api_bind($cmp.preventAlphabets),
        "input": api_bind($cmp.handleChange)
      }),
      attrs: {
        "id": api_scoped_id("passcodeInput"),
        "aria-describedby": api_scoped_id("passcodeError"),
        "name": $cmp.label
      }
    }, null), api_static_part(6, {
      attrs: {
        "id": api_scoped_id("passcodeError")
      }
    }, null), api_static_part(8, null, api_dynamic_text($cmp.alertText))]), api_static_fragment($fragment57, 16, [api_static_part(1, {
      on: _m1 || ($ctx._m1 = {
        "click": api_bind($cmp.handleSubmit)
      }),
      attrs: {
        "name": $cmp.btnName
      }
    }, null), api_static_part(2, null, api_dynamic_text($cmp.btnLabel))]), api_element("div", stc58, [$cmp.anchorLabel ? api_element("div", stc66, [api_custom_element("lightning-formatted-rich-text", formattedRichText_default3, {
      props: {
        "value": $cmp.anchorLabel
      },
      key: 19
    })]) : null, api_element("div", stc75, [$cmp.anchorContent ? api_static_fragment($fragment67, 22, [api_static_part(1, {
      on: _m2 || ($ctx._m2 = {
        "click": api_bind($cmp.ifAnchorClicked)
      })
    }, null), api_static_part(2, null, api_dynamic_text($cmp.anchorContent))]) : null, $cmp.appendtxt ? api_element("span", stc85, [api_custom_element("lightning-formatted-rich-text", formattedRichText_default3, {
      props: {
        "value": $cmp.appendtxt
      },
      key: 24
    })]) : null, $cmp.anchorContentTwo ? api_static_fragment($fragment76, 26, [api_static_part(1, {
      on: _m3 || ($ctx._m3 = {
        "click": api_bind($cmp.ifAnchortwoClicked)
      })
    }, null), api_static_part(2, null, api_dynamic_text($cmp.anchorContentTwo))]) : null])])])];
  }
  var passcode_default2 = registerTemplate(tmpl21);
  tmpl21.stylesheets = [];
  tmpl21.stylesheetToken = "lwc-5jrr2ls2160";
  if (passcode_default) {
    tmpl21.stylesheets.push.apply(tmpl21.stylesheets, passcode_default);
  }
  if (empty_scoped_default) {
    tmpl21.stylesheets.push.apply(tmpl21.stylesheets, empty_scoped_default);
  }
  freezeTemplate(tmpl21);

  // myedd-app/modules/c/passcode/passcode.js
  var Passcode = class extends LightningElement {
    constructor(...args) {
      super(...args);
      this.factorId = void 0;
      this.stateToken = void 0;
      this.title = void 0;
      this.bodyMsg = void 0;
      this.subBodyMsg = void 0;
      this.label = void 0;
      this.name = void 0;
      this.type = void 0;
      this.required = void 0;
      this.id = void 0;
      this.btnName = void 0;
      this.btnType = void 0;
      this.btnLabel = void 0;
      this.btnIcons = void 0;
      this.factorType = void 0;
      this.anchorContent = void 0;
      this.anchorContentTwo = void 0;
      this.anchorLabel = void 0;
      this.failedHeader = void 0;
      this.failedMsg = void 0;
      this.cardType = void 0;
      this.userId = void 0;
      this.showCard = false;
      this.appendtxt = void 0;
      this.decodedPhoneNumber = void 0;
      this.showPlainBodyMsg = false;
      this.isModalActive = false;
      this.alertText = void 0;
      this.passcode = void 0;
      this.fieldRequired = labels_default.Register_Reqiured;
      this.labels = {
        Enter_Your_Verification_Code: labels_default.Enter_Your_Verification_Code,
        Register_Reqiured: labels_default.Register_Reqiured,
        Authentication_Factor_Resend_Code_Email: labels_default.Authentication_Factor_Resend_Code_Email,
        Verify_Page_call_again: labels_default.Verify_Page_call_again,
        Verify_page_link_call_diff_phone_number: labels_default.Verify_page_link_call_diff_phone_number
      };
      this.runOnce = true;
      this.btn = void 0;
      this.enterKeyHandler = void 0;
      this.skipLinkTriggered = void 0;
      this.hasError = false;
      this.booleanTrue = true;
    }
    resetValues() {
      this.template.querySelector(".validate").value = "";
      this.passcode = "";
    }
    handleChange(event) {
      this.passcode = event.target.value;
      this.hideError();
    }
    showError() {
      this.template.querySelector(".edd-input").classList.add("edd-input-error");
      this.template.querySelector(".verificationcode-error").classList.remove("d-none");
      this.alertText = this.labels.Enter_Your_Verification_Code;
      this.hasError = true;
    }
    hideError() {
      this.template.querySelector(".edd-input").classList.remove("edd-input-error");
      this.template.querySelector(".verificationcode-error").classList.add("d-none");
      this.hasError = false;
    }
    isInputValid() {
      let valid = true;
      this.template.querySelectorAll(".validate").forEach((field) => {
        if (!field.checkValidity()) {
          field.reportValidity();
          valid = false;
        }
      });
      return valid;
    }
    ifAnchorClicked() {
      this.skipLinkTriggered = true;
      this.dispatchEvent(new CustomEvent("resendnewcode", {
        detail: {
          stateToken: this.stateToken,
          factorId: this.factorId,
          factortype: this.factorType
        }
      }));
      if (this.anchorContent == this.labels.Verify_Page_call_again) {
        this.dispatchEvent(new CustomEvent("callagain", {
          detail: {
            callagain: true,
            userDecodedPhoneNumber: this.decodedPhoneNumber
          }
        }));
      }
    }
    ifAnchortwoClicked() {
      this.skipLinkTriggered = true;
      if (this.anchorContentTwo == this.labels.Authentication_Factor_Resend_Code_Email) {
        this.dispatchEvent(new CustomEvent("resendnewcode", {
          detail: {
            stateToken: this.stateToken,
            factorId: this.factorId,
            factortype: this.factorType
          }
        }));
      }
      if (this.anchorContentTwo == this.labels.Verify_page_link_call_diff_phone_number) {
        this.dispatchEvent(new CustomEvent("callwithanothernumber", {
          detail: {
            callwithanothernumber: true
          }
        }));
      }
      if (this.factorType == "sms") {
        this.dispatchEvent(new CustomEvent("redirecttoprevious", {
          detail: {
            factortype: this.factorType
          }
        }));
      }
    }
    handleSubmit() {
      const code = this.passcode;
      if (code != null && code != "" && code.length !== 0 && Number.isInteger(Number.parseInt(code))) {
        if (this.isInputValid()) {
          const details = new CustomEvent("factordetails", {
            detail: {
              factorId: this.factorId,
              passcode: this.passcode,
              stateToken: this.stateToken,
              factorType: this.factorType
            }
          });
          if (this.passcode) this.eventDispatch();
          this.dispatchEvent(details);
        }
      } else this.showError();
      this.focusOnFirstInputError();
    }
    focusOnFirstInputError() {
      const field = this.template.querySelector(".edd-input");
      if (this.hasError && field) {
        field.scrollIntoView({
          behavior: "smooth",
          block: "center"
        });
        field.focus();
      }
    }
    // Letters never stay in the field: anything that is not a digit is dropped as it is typed.
    preventAlphabets(event) {
      event.target.value = event.target.value.replace(/\D/g, "");
    }
    eventDispatch() {
      this.dispatchEvent(new CustomEvent("submitcode", {
        detail: {
          factortype: this.factorType,
          UserPassCode: this.passcode
        }
      }));
    }
    renderedCallback() {
      const header = this.template.querySelector(".comp-header");
      if (header != null) document.title = header.innerHTML;
      if (this.runOnce) {
        this.runOnce = false;
        this.btn = this.template.querySelector("button[data-type=submit]");
        const field = this.template.querySelector("input");
        if (field != null) field.focus();
        this.enterKeyHandler = this.handleEnterKey.bind(this);
        document.addEventListener("keyup", this.enterKeyHandler);
      }
    }
    handleEnterKey(event) {
      if ((event.keyCode === 13 || event.key === "Enter") && this.btn != null) {
        if (window.sessionStorage.getItem("isModalPopup") === "true") {
          window.sessionStorage.setItem("isModalPopup", false);
          return;
        }
        if (this.skipLinkTriggered) this.skipLinkTriggered = false;
        else this.btn.click();
      }
    }
    disconnectedCallback() {
      document.removeEventListener("keyup", this.enterKeyHandler);
    }
    focusHeader() {
      const header = this.template.querySelector('h1[data-id="skip-content"]');
      if (header !== null) {
        header.focus();
        this.skipLinkTriggered = true;
      }
    }
    /*LWC compiler v9.7.1*/
  };
  registerDecorators(Passcode, {
    publicProps: {
      factorId: {
        config: 0
      },
      stateToken: {
        config: 0
      },
      title: {
        config: 0
      },
      bodyMsg: {
        config: 0
      },
      subBodyMsg: {
        config: 0
      },
      label: {
        config: 0
      },
      name: {
        config: 0
      },
      type: {
        config: 0
      },
      required: {
        config: 0
      },
      id: {
        config: 0
      },
      btnName: {
        config: 0
      },
      btnType: {
        config: 0
      },
      btnLabel: {
        config: 0
      },
      btnIcons: {
        config: 0
      },
      factorType: {
        config: 0
      },
      anchorContent: {
        config: 0
      },
      anchorContentTwo: {
        config: 0
      },
      anchorLabel: {
        config: 0
      },
      failedHeader: {
        config: 0
      },
      failedMsg: {
        config: 0
      },
      cardType: {
        config: 0
      },
      userId: {
        config: 0
      },
      showCard: {
        config: 0
      },
      appendtxt: {
        config: 0
      },
      decodedPhoneNumber: {
        config: 0
      },
      showPlainBodyMsg: {
        config: 0
      },
      isModalActive: {
        config: 0
      }
    },
    publicMethods: ["resetValues", "focusHeader"],
    fields: ["alertText", "passcode", "fieldRequired", "labels", "runOnce", "btn", "enterKeyHandler", "skipLinkTriggered", "hasError", "booleanTrue"]
  });
  var __lwc_component_class_internal21 = registerComponent(Passcode, {
    tmpl: passcode_default2,
    sel: "c-passcode",
    apiVersion: 66
  });
  var passcode_default3 = __lwc_component_class_internal21;

  // myedd-app/modules/c/mfaFactorChallenge/mfaFactorChallenge.html
  var $fragment119 = parseFragment`<div class="edd-form-information${0}"${2}><h1 class="edd-mr-bottom comp-header${0}" data-id="skip-content"${2}>${"t2"}</h1><p class="intro-text edd-mr-bottom${0}"${2}>${"t4"}</p></div>`;
  var $fragment215 = parseFragment`<div class="edd-form-information${0}"${2}><div class="form-element${0}"${2}><button class="edd-btn edd-btn-primary${0}"${2}>${"t3"}</button></div></div>`;
  var $fragment311 = parseFragment`<div class="slds-modal__content slds-p-around_small${0}"${"a0:id"}${2}><div class="body-text${0}"${2}>${"t2"}</div></div>`;
  var $fragment48 = parseFragment`<div class="slds-text-align--right${0}"${2}><button data-id="closeButton" class="edd-btn edd-btn-primary slds-p-around_xx-small${0}"${2}>${"t2"}</button></div>`;
  var $fragment58 = parseFragment`<div class="slds-modal__content slds-p-around_small${0}"${"a0:id"}${2}><div class="body-text${0}"${2}>${"t2"}</div></div>`;
  var $fragment68 = parseFragment`<div class="slds-text-align--right${0}"${2}><button data-id="closeButton" class="edd-btn edd-btn-primary slds-p-around_xx-small${0}"${2}>${"t2"}</button></div>`;
  var stc018 = {
    classMap: {
      "container": true
    },
    key: 0
  };
  var stc116 = {
    classMap: {
      "absolute-full": true
    },
    props: {
      "variant": "brand",
      "alternativeText": "Loading...",
      "size": "medium"
    },
    key: 1
  };
  var stc210 = {
    "data-id": "childModal"
  };
  var stc310 = {
    slotAssignment: "content",
    key: 13
  };
  var stc410 = {
    slotAssignment: "footer",
    key: 16
  };
  var stc59 = {
    "data-id": "childModalResentAgain"
  };
  var stc67 = {
    slotAssignment: "content",
    key: 20
  };
  var stc76 = {
    slotAssignment: "footer",
    key: 23
  };
  function tmpl22($api, $cmp, $slotset, $ctx) {
    const { c: api_custom_element, h: api_element, gid: api_scoped_id, b: api_bind, d: api_dynamic_text, sp: api_static_part, st: api_static_fragment } = $api;
    const { _m0, _m1, _m2, _m3, _m4, _m5, _m6, _m7, _m8 } = $ctx;
    return [$cmp.isLoading ? api_element("div", stc018, [api_custom_element("lightning-spinner", spinner_default3, stc116)]) : null, !$cmp.isLoading ? $cmp.showVoicePassCode ? api_custom_element("c-passcode", passcode_default3, {
      props: {
        "stateToken": $cmp.statetoken,
        "factorId": $cmp.factorid,
        "factorType": $cmp.factor,
        "title": $cmp.label.Enter_code_received_note,
        "showPlainBodyMsg": $cmp.booleanTrue,
        "bodyMsg": $cmp.factorPassCodeNote,
        "label": $cmp.label.Verification_Code,
        "id": api_scoped_id($cmp.factor),
        "btnName": $cmp.buttonText,
        "btnLabel": $cmp.buttonText,
        "btnType": "primary",
        "anchorLabel": $cmp.label.Verify_page_link_Didnt_Didnt_get_the_call,
        "anchorContent": $cmp.label.Send_another_voice_call_link_note,
        "isModalActive": $cmp.isModalActive
      },
      key: 2,
      on: _m0 || ($ctx._m0 = {
        "resendnewcode": api_bind($cmp.handleNewCodeFactor),
        "factordetails": api_bind($cmp.handlefactorDetails)
      })
    }) : null : null, !$cmp.isLoading ? $cmp.showEmailPassCode ? api_custom_element("c-passcode", passcode_default3, {
      props: {
        "stateToken": $cmp.statetoken,
        "factorId": $cmp.factorid,
        "factorType": $cmp.factor,
        "title": $cmp.label.Enter_code_received_note,
        "showPlainBodyMsg": $cmp.booleanTrue,
        "bodyMsg": $cmp.factorPassCodeNote,
        "label": $cmp.label.Verification_Code,
        "id": api_scoped_id($cmp.factor),
        "btnName": $cmp.buttonText,
        "btnLabel": $cmp.buttonText,
        "btnType": "primary",
        "anchorLabel": $cmp.label.Authentication_Email_Factor_Question,
        "appendtxt": $cmp.label.Authentication_Factor_Resend_Code_Email_Text,
        "anchorContentTwo": $cmp.label.Authentication_Factor_Resend_Code_Email,
        "isModalActive": $cmp.isModalActive
      },
      key: 3,
      on: _m1 || ($ctx._m1 = {
        "resendnewcode": api_bind($cmp.handleNewCodeFactor),
        "factordetails": api_bind($cmp.handlefactorDetails)
      })
    }) : null : null, !$cmp.isLoading ? $cmp.showSMSPassCode ? api_custom_element("c-passcode", passcode_default3, {
      props: {
        "stateToken": $cmp.statetoken,
        "factorId": $cmp.factorid,
        "factorType": $cmp.factor,
        "title": $cmp.label.Enter_code_received_note,
        "showPlainBodyMsg": $cmp.booleanTrue,
        "bodyMsg": $cmp.factorPassCodeNote,
        "label": $cmp.label.Verification_Code,
        "id": api_scoped_id($cmp.factor),
        "btnName": $cmp.buttonText,
        "btnLabel": $cmp.buttonText,
        "btnType": "primary",
        "anchorLabel": $cmp.label.Authentication_Text_Factor_Question,
        "anchorContent": $cmp.label.Resend_a_new_code_message,
        "isModalActive": $cmp.isModalActive
      },
      key: 4,
      on: _m2 || ($ctx._m2 = {
        "resendnewcode": api_bind($cmp.handleNewCodeFactor),
        "factordetails": api_bind($cmp.handlefactorDetails)
      })
    }) : null : null, !$cmp.isLoading ? $cmp.isVerificationExpired ? api_static_fragment($fragment119, 6, [api_static_part(2, null, api_dynamic_text($cmp.label.Verification_Code_Expired_Header)), api_static_part(4, null, api_dynamic_text($cmp.label.Verification_Code_Expired_Error_Message))]) : null : null, !$cmp.isLoading ? $cmp.isVerificationExpired ? api_static_fragment($fragment215, 8, [api_static_part(2, {
      on: _m3 || ($ctx._m3 = {
        "click": api_bind($cmp.returnToLogin)
      })
    }, null), api_static_part(3, null, api_dynamic_text($cmp.label.BackToLogin))]) : null : null, !$cmp.isLoading ? $cmp.showVoiceInvalid ? api_custom_element("c-passcode", passcode_default3, {
      props: {
        "stateToken": $cmp.statetoken,
        "factorId": $cmp.factorid,
        "factorType": $cmp.factor,
        "title": $cmp.label.Enter_code_received_note,
        "showPlainBodyMsg": $cmp.booleanTrue,
        "bodyMsg": $cmp.factorPassCodeNote,
        "label": $cmp.label.Verification_Code,
        "id": api_scoped_id($cmp.factor),
        "btnName": $cmp.buttonText,
        "btnLabel": $cmp.buttonText,
        "btnType": "primary",
        "anchorLabel": $cmp.label.Verify_page_link_Didnt_Didnt_get_the_call,
        "anchorContent": $cmp.label.Send_another_voice_call_link_note,
        "showCard": $cmp.booleanTrue,
        "cardType": "error",
        "failedHeader": $cmp.label.Verify_your_Identity_Error_Header,
        "failedMsg": $cmp.label.Verify_your_Identity_Error_Note,
        "isModalActive": $cmp.isModalActive
      },
      key: 9,
      on: _m4 || ($ctx._m4 = {
        "resendnewcode": api_bind($cmp.handleNewCodeFactor),
        "factordetails": api_bind($cmp.handlefactorDetails)
      })
    }) : null : null, !$cmp.isLoading ? $cmp.showEmailInvalid ? api_custom_element("c-passcode", passcode_default3, {
      props: {
        "stateToken": $cmp.statetoken,
        "factorId": $cmp.factorid,
        "factorType": $cmp.factor,
        "title": $cmp.label.Enter_code_received_note,
        "showPlainBodyMsg": $cmp.booleanTrue,
        "bodyMsg": $cmp.factorPassCodeNote,
        "label": $cmp.label.Verification_Code,
        "id": api_scoped_id($cmp.factor),
        "btnName": $cmp.buttonText,
        "btnLabel": $cmp.buttonText,
        "btnType": "primary",
        "anchorLabel": $cmp.label.Authentication_Email_Factor_Question,
        "appendtxt": $cmp.label.Authentication_Factor_Resend_Code_Email_Text,
        "anchorContentTwo": $cmp.label.Authentication_Factor_Resend_Code_Email,
        "showCard": $cmp.booleanTrue,
        "cardType": "error",
        "failedHeader": $cmp.label.Verify_your_Identity_Error_Header,
        "failedMsg": $cmp.label.Verify_your_Identity_Error_Note_Email,
        "isModalActive": $cmp.isModalActive
      },
      key: 10,
      on: _m5 || ($ctx._m5 = {
        "resendnewcode": api_bind($cmp.handleNewCodeFactor),
        "factordetails": api_bind($cmp.handlefactorDetails)
      })
    }) : null : null, !$cmp.isLoading ? $cmp.showSMSInvalid ? api_custom_element("c-passcode", passcode_default3, {
      props: {
        "stateToken": $cmp.statetoken,
        "factorId": $cmp.factorid,
        "factorType": $cmp.factor,
        "title": $cmp.label.Enter_code_received_note,
        "showPlainBodyMsg": $cmp.booleanTrue,
        "bodyMsg": $cmp.factorPassCodeNote,
        "label": $cmp.label.Verification_Code,
        "id": api_scoped_id($cmp.factor),
        "btnName": $cmp.buttonText,
        "btnLabel": $cmp.buttonText,
        "btnType": "primary",
        "anchorLabel": $cmp.label.Authentication_Text_Factor_Question,
        "anchorContent": $cmp.label.Resend_a_new_code_message,
        "showCard": $cmp.booleanTrue,
        "cardType": "error",
        "failedHeader": $cmp.label.Verify_your_Identity_Error_Header,
        "failedMsg": $cmp.label.Verify_your_Identity_Error_Note,
        "isModalActive": $cmp.isModalActive
      },
      key: 11,
      on: _m6 || ($ctx._m6 = {
        "resendnewcode": api_bind($cmp.handleNewCodeFactor),
        "factordetails": api_bind($cmp.handlefactorDetails)
      })
    }) : null : null, api_custom_element("c-app-modal", appModal_default3, {
      attrs: stc210,
      props: {
        "headerName": $cmp.modalHeader,
        "modalSize": "small"
      },
      key: 12
    }, [api_element("div", stc310, [api_static_fragment($fragment311, 15, [api_static_part(0, {
      attrs: {
        "id": api_scoped_id("modal-content-id-1")
      }
    }, null), api_static_part(2, null, api_dynamic_text($cmp.modalBodyMsg))])]), api_element("div", stc410, [api_static_fragment($fragment48, 18, [api_static_part(1, {
      on: _m7 || ($ctx._m7 = {
        "click": api_bind($cmp.closeModal)
      })
    }, null), api_static_part(2, null, api_dynamic_text($cmp.label.Close))])])]), api_custom_element("c-app-modal", appModal_default3, {
      attrs: stc59,
      props: {
        "headerName": $cmp.modalHeaderResentAgain,
        "modalSize": "small"
      },
      key: 19
    }, [api_element("div", stc67, [api_static_fragment($fragment58, 22, [api_static_part(0, {
      attrs: {
        "id": api_scoped_id("modal-content-id-2")
      }
    }, null), api_static_part(2, null, api_dynamic_text($cmp.modalBodyMsgResentAgain))])]), api_element("div", stc76, [api_static_fragment($fragment68, 25, [api_static_part(1, {
      on: _m8 || ($ctx._m8 = {
        "click": api_bind($cmp.closeResentModal)
      })
    }, null), api_static_part(2, null, api_dynamic_text($cmp.label.Close))])])])];
  }
  var mfaFactorChallenge_default2 = registerTemplate(tmpl22);
  tmpl22.stylesheets = [];
  tmpl22.stylesheetToken = "lwc-gah8oofuo0";
  if (mfaFactorChallenge_default) {
    tmpl22.stylesheets.push.apply(tmpl22.stylesheets, mfaFactorChallenge_default);
  }
  if (empty_scoped_default) {
    tmpl22.stylesheets.push.apply(tmpl22.stylesheets, empty_scoped_default);
  }
  freezeTemplate(tmpl22);

  // myedd-app/modules/c/mfaFactorChallenge/mfaFactorChallenge.js
  var MfaFactorChallenge = class extends LightningElement {
    constructor(...args) {
      super(...args);
      this.passcodescreen = void 0;
      this.invalid = void 0;
      this.expire = void 0;
      this.factor = void 0;
      this.statetoken = void 0;
      this.factorid = void 0;
      this.factorChallengeDetail = {};
      this.showSpinner = false;
      this.hashEmail = void 0;
      this.languageChosen = void 0;
      this.decodedEmail = void 0;
      this.isModalActive = false;
      this.hashingEmail = void 0;
      this.secQuestion = void 0;
      this.uniqueId = void 0;
      this.securityQuestionToken = void 0;
      this.label = {
        InvalidPasscodeAnswer: labels_default.InvalidPasscodeAnswer,
        InvalidTokenProvided: labels_default.SessionTimeOut,
        Close: labels_default.Close,
        Email_Already_Resent_Message: labels_default.Email_Already_Resent_Message,
        Resent_Error_Message: labels_default.Resent_Error_Message,
        Text_Already_Resent_Message: labels_default.Text_Already_Resent_Message,
        Already_Called_Again_Message: labels_default.Already_Called_Again_Message,
        Email_Already_Resent: labels_default.Email_Already_Resent,
        Text_Already_Resent: labels_default.Text_Already_Resent,
        Already_Called_Again: labels_default.Already_Called_Again,
        Text_Resent: labels_default.Text_Resent,
        Email_Resent: labels_default.Email_Resent,
        Called_Again: labels_default.Called_Again,
        Verification_Code: labels_default.Verification_Code,
        Verification_Code_Expired_Header: labels_default.Verification_Code_Expired_Header,
        Verification_Code_Expired_Error_Message: labels_default.Verification_Code_Expired_Error_Message,
        Verify_your_Identity_Error_Note: labels_default.Verify_your_Identity_Error_Note,
        One_time_passcode_to_email: labels_default.One_time_passcode_to_email,
        Authentication_Text_Factor_Question: labels_default.Authentication_Text_Factor_Question,
        Resend_a_new_code_message: labels_default.Resend_a_new_code_message,
        One_time_passcode_to_voice_call: labels_default.One_time_passcode_to_voice_call,
        // The card over a wrong code is headed "Incorrect Code".
        Verify_your_Identity_Error_Header: labels_default.Card_Header_Error,
        One_time_passcode_to_mobile_text: labels_default.One_time_passcode_to_mobile_text,
        Enter_code_received_note: labels_default.Enter_code_received_note,
        Send_another_voice_call_link_note: labels_default.Send_another_voice_call_link_note,
        Resend_Voice_Call_Passcode_Message: labels_default.Resend_Voice_Call_Passcode_Message,
        Resend_SMS_Passcode_Message: labels_default.Resend_SMS_Passcode_Message,
        Resend_Email_Passcode_Message: labels_default.Resend_Email_Passcode_Message,
        Verify_your_Identity_Error_Note_Email: labels_default.Verify_your_Identity_Error_Note_Email,
        Authentication_Factor_Resend_Code_Email: labels_default.Authentication_Factor_Resend_Code_Email,
        Authentication_Factor_Resend_Code_Email_Text: labels_default.Authentication_Factor_Resend_Code_Email_Text,
        Authentication_Email_Factor_Question: labels_default.Authentication_Email_Factor_Question,
        Registration_Submit: labels_default.Registration_Submit,
        Resent_Email_Error_Message: labels_default.Resent_Email_Error_Message,
        BackToLogin: labels_default.Back_To_Login,
        Verify_page_link_Didnt_Didnt_get_the_call: labels_default.Verify_page_link_Didnt_Didnt_get_the_call
      };
      this.isLoading = false;
      this.isAlreadyCalled = false;
      this.verifyEmail = false;
      this.verificationEmailExpired = false;
      this.invalidEmailCode = false;
      this.verifySMSCode = false;
      this.verificationSMSCodeExpired = false;
      this.invalidTextCode = false;
      this.verifyVoiceCode = false;
      this.verificationVoiceCodeExpired = false;
      this.invalidVoiceCode = false;
      this.showError = false;
      this.calloutErrorMsg = "";
      this.updateEmail = false;
      this.stateTokenValue = void 0;
      this.userEmailId = void 0;
      this.languageMap = /* @__PURE__ */ new Map();
      this.booleanTrue = true;
    }
    get isPassCodeScreen() {
      return this.verifyEmail || this.verifySMSCode || this.verifyVoiceCode;
    }
    get isVerificationExpired() {
      return this.verificationEmailExpired || this.verificationSMSCodeExpired || this.verificationVoiceCodeExpired;
    }
    get invalidPassCode() {
      return this.invalidVoiceCode || this.invalidTextCode || this.invalidEmailCode;
    }
    get isEmailFactor() {
      return this.factor && this.factor === "email";
    }
    get isSMSFactor() {
      return this.factor && this.factor === "sms";
    }
    get isVoiceFactor() {
      return this.factor && this.factor === "call";
    }
    get showVoicePassCode() {
      return this.isPassCodeScreen && this.isVoiceFactor;
    }
    get showEmailPassCode() {
      return this.isPassCodeScreen && this.isEmailFactor;
    }
    get showSMSPassCode() {
      return this.isPassCodeScreen && this.isSMSFactor;
    }
    get showVoiceInvalid() {
      return this.invalidPassCode && this.isVoiceFactor;
    }
    get showEmailInvalid() {
      return this.invalidPassCode && this.isEmailFactor;
    }
    get showSMSInvalid() {
      return this.invalidPassCode && this.isSMSFactor;
    }
    get buttonText() {
      return this.factor ? this.label.Registration_Submit : "";
    }
    get factorPassCodeNote() {
      if (this.factor === "email") return this.label.One_time_passcode_to_email.replace("{0}", this.factorChallengeDetail.factorProfileEmail);
      if (this.factor === "sms") return this.label.One_time_passcode_to_mobile_text.replace("{0}", this.factorChallengeDetail.factorProfilePhone);
      if (this.factor === "call") return this.label.One_time_passcode_to_voice_call.replace("{0}", this.factorChallengeDetail.factorProfilePhone);
      return "";
    }
    get modalHeader() {
      return this.factor === "email" ? this.label.Email_Resent : this.factor === "sms" ? this.label.Text_Resent : this.factor === "call" ? this.label.Called_Again : "";
    }
    get modalBodyMsg() {
      return this.factor === "email" ? this.label.Resend_Email_Passcode_Message : this.factor === "sms" ? this.label.Resend_SMS_Passcode_Message : this.factor === "call" ? this.label.Resend_Voice_Call_Passcode_Message : "";
    }
    get modalHeaderResentAgain() {
      return this.factor === "email" ? this.label.Email_Already_Resent : this.factor === "sms" ? this.label.Text_Already_Resent : this.factor === "call" ? this.label.Already_Called_Again : "";
    }
    get modalBodyMsgResentAgain() {
      return this.factor === "email" ? this.label.Email_Already_Resent_Message : this.factor === "sms" ? this.label.Text_Already_Resent_Message : this.factor === "call" ? this.label.Already_Called_Again_Message : "";
    }
    connectedCallback() {
      this.handleInit();
    }
    renderedCallback() {
      const header = this.template.querySelector(".comp-header");
      if (header != null) document.title = header.innerHTML;
    }
    handleInit() {
      const params = new URL(location.href).searchParams;
      this.stateTokenValue = params.get("stateToken");
      const hash = decodeURIComponent(window.localStorage.getItem("hashEmail"));
      this.userEmailId = `${encodeURIComponent(hash)}`;
      const language = params.get("language");
      this.languageChosen = language != null && language.length > 0 ? language : "en_US";
      this.handleSupportedLanguageDetails();
      this.identity = this.passcodescreen;
      const state = (location.hash || "").replace(/^#/, "").split("&")[0];
      const factorId = window.localStorage.getItem("factorid");
      const factor = window.localStorage.getItem("factor");
      const detail = JSON.parse(window.localStorage.getItem("factordetail"));
      if (typeof detail === "object" && detail !== null) this.factorChallengeDetail = detail;
      if (params.get("email") == "change") this.updateEmail = true;
      if (factorId != null && factorId.length > 0) {
        this.factorid = factorId;
        this.factor = factor;
      }
      if (state == "code") this.setValues(true, true, false, false, false);
      else if (state == "expired") this.setValues(false, false, true, false, false);
      this.setExpireAndInvalid(this.factor, this.identity, this.expire, this.invalid);
    }
    handleSupportedLanguageDetails() {
      getSupportedLanguageList().then((rows) => {
        if (rows) for (const row of rows) this.languageMap.set(row.Language_Code__c, row);
      }).catch(() => {
        this.handleUnknowError();
      });
    }
    setValues(passcode, identity, expire, invalid, locked) {
      this.passcode = passcode;
      this.identity = identity;
      this.expire = expire;
      this.invalid = invalid;
      this.userAccountLocked = locked;
    }
    setExpireAndInvalid(factor, identity, expire, invalid) {
      if (factor === "sms") {
        this.verifySMSCode = identity;
        this.verificationSMSCodeExpired = expire;
        this.invalidTextCode = invalid;
      } else if (factor === "email") {
        this.verifyEmail = identity;
        this.verificationEmailExpired = expire;
        this.invalidEmailCode = invalid;
      } else if (factor === "call") {
        this.verifyVoiceCode = identity;
        this.verificationVoiceCodeExpired = expire;
        this.invalidVoiceCode = invalid;
      }
    }
    handlefactorDetails(event) {
      event.preventDefault();
      event.stopPropagation();
      if (this.isAlreadyCalled) return;
      this.isAlreadyCalled = true;
      this.stateToken = event.detail.stateToken;
      this.passcode = event.detail.passcode;
      this.factorid = event.detail.factorId || window.localStorage.getItem("factorid");
      this.factorType = event.detail.factorType;
      this.resetValues();
      this.isLoading = true;
      mfaChallengeVerify({
        stateToken: this.stateToken,
        passcode: this.passcode,
        factorId: this.factorid,
        hashEmail: this.userEmailId
      }).then((r) => {
        const hasQuestion = window.localStorage.getItem("securityQuestion");
        if (r.cookieToken != null && r.cookieToken.length > 0 && this.updateEmail) {
          this.resetLocalStorage();
          window.localStorage.setItem("sessionStorage", r.cookieToken);
          window.sessionStorage.setItem(this.decodedEmail, r.cookieToken);
          this.navigateReturnToProfile();
        } else if (r.cookieToken != null && r.cookieToken.length > 0 && r.appLink != null) {
          this.securityQuestionToken = r.securityQuestionToken;
          window.localStorage.setItem("sessionStorage", r.cookieToken);
          window.localStorage.setItem("sessionId", r.sessionId);
          window.localStorage.setItem("expirationTime", r.sessionExpirationTime);
          window.sessionStorage.setItem(this.decodedEmail, r.cookieToken);
          const appLink = r.appLink;
          if (hasQuestion && hasQuestion != "false") this.navigateToAppLink(appLink);
          else if (this.decodedEmail != null && this.decodedEmail.length > 0) {
            getSecurityQuestionUser({
              email: this.decodedEmail
            }).then((user) => {
              this.secQuestion = user.securityQuestion;
              if (this.secQuestion != null && this.secQuestion != "" && this.secQuestion != "null") this.navigateToAppLink(appLink);
              else this.navigateToMFASecurityQuestion();
            }).catch(() => {
              this.handleUnknowError();
            });
          }
        } else if (r.status == "Expired") {
          this.isLoading = false;
          this.identity = false;
          this.expire = true;
          this.invalid = false;
          this.setExpireAndInvalid(this.factorType, this.identity, this.expire, this.invalid);
          location.assign("#expired");
        } else if (r.status.toLowerCase() == "forbidden") {
          if (r.errorSummary.toLowerCase() == "user locked") {
            this.resetLocalStorage();
            this.navigateToAccountLocked();
            return;
          }
          if (r.errorSummary != this.label.InvalidPasscodeAnswer) {
            this.handleUnknowError();
            return;
          }
          this.invalid = true;
          this.isLoading = false;
          this.identity = false;
          this.expire = false;
          this.setExpireAndInvalid(this.factorType, this.identity, this.expire, this.invalid);
        } else if (r.status == "PASSWORD_EXPIRED") {
          this.securityQuestionToken = r.securityQuestionToken;
          openSitePage("/s/scppasswordexpired?language=" + this.languageChosen + "&statetoken=" + this.stateTokenValue + "&userEmail=" + this.userEmailId + "&token=" + this.securityQuestionToken);
        } else {
          this.cardType = "error";
          this.handleUnknowError();
          this.isLoading = false;
        }
      }).catch(() => {
        this.cardType = "error";
        this.handleUnknowError();
        this.isLoading = false;
      }).finally(() => {
        this.isAlreadyCalled = false;
      });
    }
    resetLocalStorage() {
      for (const key of ["factorid", "phone", "hashEmail", "factor", "factordetail", "updatePassword", "oldPassword", "securityQuestion", "updatepassword"]) {
        window.localStorage.removeItem(key);
      }
      window.sessionStorage.removeItem("requestStartTime");
    }
    showCodeScreen() {
      this.isLoading = false;
      this.identity = true;
      this.invalid = false;
      this.expire = false;
      this.setExpireAndInvalid(this.factorType, this.identity, this.expire, this.invalid);
    }
    showAlreadySent() {
      this.showCodeScreen();
      this.template.querySelector('c-app-modal[data-id="childModalResentAgain"]').displayModal(true);
      window.localStorage.setItem("modalClosed", true);
    }
    handleNewCodeFactor(event) {
      event.preventDefault();
      event.stopPropagation();
      this.resetValues();
      const stateToken = event.detail.stateToken;
      const factorId = event.detail.factorId;
      const factorType = event.detail.factortype;
      const sentAt = window.sessionStorage.getItem("requestStartTime");
      if (factorType != "email" && sentAt != null && sentAt.length > 0) {
        if (((/* @__PURE__ */ new Date()).getTime() - new Date(sentAt).getTime()) / 1e3 <= 30) {
          this.showAlreadySent();
          return;
        }
      }
      mfaChallengeResend({
        stateToken,
        factorId
      }).then((r) => {
        if (r.calloutResponse === "ERROR") {
          this.calloutErrorMsg = r.errorSummary;
          if (this.calloutErrorMsg.includes(this.label.Resent_Error_Message) || this.calloutErrorMsg.includes(this.label.Resent_Email_Error_Message)) this.showAlreadySent();
          if (this.calloutErrorMsg.includes(this.label.InvalidTokenProvided)) this.navigateToSessionTimeout();
          this.cardType = "error";
          this.factorid = factorId;
          this.statetoken = stateToken;
        } else {
          this.showCodeScreen();
          this.template.querySelector('c-app-modal[data-id="childModal"]').displayModal(true);
          window.localStorage.setItem("modalClosed", true);
          this.factor = r.factorType;
          this.factorChallengeDetail = {
            ...r
          };
          window.localStorage.setItem("factorid", r.factorId);
          window.localStorage.setItem("factor", r.factorType);
          window.localStorage.setItem("factordetail", JSON.stringify(this.factorChallengeDetail));
          this.dispatchEvent(new CustomEvent("factortype", {
            detail: {
              factor: r.factorType,
              id: r.factorId,
              factorChallenge: this.factorChallengeDetail
            }
          }));
          window.sessionStorage.setItem("requestStartTime", /* @__PURE__ */ new Date());
        }
      }).catch(() => {
        this.cardType = "error";
        this.handleUnknowError();
      });
    }
    closeModal() {
      const modal = this.template.querySelector('c-app-modal[data-id="childModal"]');
      if (modal) {
        window.localStorage.setItem("modalClosed", true);
        modal.displayModal(false);
      }
    }
    closeResentModal() {
      const modal = this.template.querySelector('c-app-modal[data-id="childModalResentAgain"]');
      if (modal) {
        window.localStorage.setItem("modalClosed", true);
        modal.displayModal(false);
      }
    }
    navigateToMFASecurityQuestion() {
      openSitePage("/s/securityquestion?language=" + this.languageChosen + "&userEmail=" + this.hashEmail + "&token=" + this.securityQuestionToken + "#squestion");
    }
    resetValues() {
      this.closeModal();
      this.closeResentModal();
      this.cardType = "error";
      this.showError = false;
    }
    returnToLogin() {
      openSitePage("/s/scplogin?language=" + this.languageChosen);
    }
    navigateToAccountLocked() {
      openSitePage("/s/scpaccountlocked?language=" + this.languageChosen + "&userEmail=" + this.hashEmail);
    }
    navigateReturnToProfile() {
      openSitePage("/s/scpprofile?language=" + this.languageChosen + "&userEmail=" + this.hashEmail + "&email=change");
    }
    handleUnknowError() {
      openSitePage("/s/unknown-error?language=" + this.languageChosen);
    }
    navigateToSessionTimeout() {
      openSitePage("/s/scpsessiontimeout?language=" + this.languageChosen);
    }
    makeUserSessionOut() {
      closeSessionWithId({
        uniqueNumber: this.uniqueId
      }).then((r) => {
        if (r && r.logoutViaSLO === true) window.open(r.logoutURL, "_self");
        else this.resetLocalStorage();
      }).catch(() => {
        this.resetLocalStorage();
      });
    }
    focusHeader() {
      if (this.isPassCodeScreen || this.invalidPassCode) this.template.querySelector("c-passcode").focusHeader();
      else if (this.isVerificationExpired) {
        const header = this.template.querySelector('h1[data-id="skip-content"]');
        if (header !== null) header.focus();
      }
    }
    navigateToAppLink(appLink) {
      this.resetLocalStorage();
      const code = new URL(location.href).searchParams.get("language");
      const row = this.languageMap.get(code);
      const sessionLanguage = row && row !== "undefined" && row.Session_Language__c ? row.Session_Language__c : "en-US";
      window.localStorage.setItem("sessionLanguage", sessionLanguage);
      window.localStorage.setItem("back_screen", "mfachallenge");
      openSitePage(appLink);
    }
    /*LWC compiler v9.7.1*/
  };
  registerDecorators(MfaFactorChallenge, {
    publicProps: {
      passcodescreen: {
        config: 0
      },
      invalid: {
        config: 0
      },
      expire: {
        config: 0
      },
      factor: {
        config: 0
      },
      statetoken: {
        config: 0
      },
      factorid: {
        config: 0
      },
      factorChallengeDetail: {
        config: 0
      },
      showSpinner: {
        config: 0
      },
      hashEmail: {
        config: 0
      },
      languageChosen: {
        config: 0
      },
      decodedEmail: {
        config: 0
      },
      isModalActive: {
        config: 0
      }
    },
    publicMethods: ["handleInit", "focusHeader"],
    fields: ["hashingEmail", "secQuestion", "uniqueId", "securityQuestionToken", "label", "isLoading", "isAlreadyCalled", "verifyEmail", "verificationEmailExpired", "invalidEmailCode", "verifySMSCode", "verificationSMSCodeExpired", "invalidTextCode", "verifyVoiceCode", "verificationVoiceCodeExpired", "invalidVoiceCode", "showError", "calloutErrorMsg", "updateEmail", "stateTokenValue", "userEmailId", "languageMap", "booleanTrue"]
  });
  var __lwc_component_class_internal22 = registerComponent(MfaFactorChallenge, {
    tmpl: mfaFactorChallenge_default2,
    sel: "c-mfa-factor-challenge",
    apiVersion: 66
  });
  var mfaFactorChallenge_default3 = __lwc_component_class_internal22;

  // myedd-app/modules/c/mfaChallenge/mfaChallenge.html
  var $fragment120 = parseFragment`<a href="javascript:void(0)" class="skip-link${0}"${2}>Skip to Main Content</a>`;
  var stc019 = {
    "pageName": "scpmfachallenge"
  };
  var stc117 = {
    classMap: {
      "container-fluid": true,
      "main-content": true
    },
    key: 3
  };
  var stc211 = {
    classMap: {
      "row": true,
      "justify-content-md-center": true,
      "edd-body": true
    },
    key: 4
  };
  var stc311 = {
    classMap: {
      "col": true,
      "col-lg-6": true,
      "center-div": true
    },
    key: 5
  };
  var stc411 = {
    classMap: {
      "left-div-form": true
    },
    key: 6
  };
  var stc510 = {
    classMap: {
      "edd-form-information": true
    },
    key: 7
  };
  function tmpl23($api, $cmp, $slotset, $ctx) {
    const { b: api_bind, sp: api_static_part, st: api_static_fragment, c: api_custom_element, h: api_element } = $api;
    const { _m0, _m1, _m2, _m3, _m4, _m5 } = $ctx;
    return [!$cmp.showTemplate ? api_static_fragment($fragment120, 1, [api_static_part(0, {
      on: _m1 || ($ctx._m1 = {
        "click": api_bind($cmp.handleSkipLink)
      })
    }, null)]) : null, !$cmp.showTemplate ? api_custom_element("c-global-header", globalHeader_default3, {
      props: stc019,
      key: 2,
      on: _m2 || ($ctx._m2 = {
        "trackmodal": api_bind($cmp.handleModal)
      })
    }) : null, !$cmp.showTemplate ? api_element("div", stc117, [api_element("div", stc211, [api_element("div", stc311, [api_element("div", stc411, [api_element("div", stc510, [$cmp.screens.factorTypeScreen.isActive ? api_custom_element("c-mfa-challenge-factor-type", mfaChallengeFactorType_default3, {
      props: {
        "showSpinner": $cmp.showSpinner,
        "decodedEmail": $cmp.decodedEmail,
        "userId": $cmp.userId,
        "languageChosen": $cmp.languageChosen
      },
      key: 8,
      on: _m3 || ($ctx._m3 = {
        "factortype": api_bind($cmp.handlefactorType)
      })
    }) : null, $cmp.screens.factorChallenge.isActive ? api_custom_element("c-mfa-factor-challenge", mfaFactorChallenge_default3, {
      props: {
        "statetoken": $cmp.stateToken,
        "passcodescreen": $cmp.passcodescreen,
        "factor": $cmp.factor,
        "factorid": $cmp.factorid,
        "expire": $cmp.expire,
        "invalid": $cmp.invalid,
        "decodedEmail": $cmp.decodedEmail,
        "factorChallengeDetail": $cmp.factorChallengeDetail,
        "hashEmail": $cmp.hashingEmail,
        "isModalActive": $cmp.isModalActive
      },
      key: 9,
      on: _m4 || ($ctx._m4 = {
        "sendnewcode": api_bind($cmp.handleNewCode),
        "trackmodal": api_bind($cmp.handleModal)
      })
    }) : null])])])])]) : null, !$cmp.showTemplate ? api_custom_element("c-global-footer", globalFooter_default3, {
      key: 10,
      on: _m5 || ($ctx._m5 = {
        "trackmodal": api_bind($cmp.handleModal)
      })
    }) : null];
  }
  var mfaChallenge_default2 = registerTemplate(tmpl23);
  tmpl23.stylesheets = [];
  tmpl23.stylesheetToken = "lwc-14f3pqe3qkh";
  if (mfaChallenge_default) {
    tmpl23.stylesheets.push.apply(tmpl23.stylesheets, mfaChallenge_default);
  }
  if (empty_scoped_default) {
    tmpl23.stylesheets.push.apply(tmpl23.stylesheets, empty_scoped_default);
  }
  freezeTemplate(tmpl23);

  // myedd-app/modules/c/mfaChallenge/mfaChallenge.js
  var MfaChallenge = class extends LightningElement {
    constructor(...args) {
      super(...args);
      this.screens = {
        factorTypeScreen: {
          isActive: false
        },
        factorChallenge: {
          isActive: false
        }
      };
      this.factor = void 0;
      this.factorid = void 0;
      this.passcodescreen = void 0;
      this.invalid = void 0;
      this.expire = void 0;
      this.hashingEmail = void 0;
      this.userId = void 0;
      this.decodedEmail = void 0;
      this.showError = void 0;
      this.cardType = void 0;
      this._handler = void 0;
      this.isModalActive = false;
      this.showSpinner = false;
      this.languageChosen = void 0;
      this.factorChallengeDetail = {};
      this.showTemplate = window.localStorage.getItem("redirectToProfile");
    }
    connectedCallback() {
      this.invokeInit();
    }
    async invokeInit() {
      const cameFrom = window.localStorage.getItem("back_screen");
      if (cameFrom != null && cameFrom.length > 0) window.history.forward();
      if (this.showTemplate) {
        const profile = window.localStorage.getItem("profilePage");
        window.localStorage.removeItem("redirectToProfile");
        window.localStorage.removeItem("profilePage");
        window.open(profile, "_self");
      }
      window.addEventListener("hashchange", this._handler = this.handleURLChange.bind(this));
      const params = new URL(location.href).searchParams;
      const hash = `${encodeURIComponent(params.get("userEmail"))}`;
      this.hashingEmail = hash;
      if (hash == null || hash.length === 0) return;
      const language = params.get("language");
      this.languageChosen = language != null && language.length > 0 ? language : "en_US";
      const known = window.sessionStorage.getItem(hash);
      if (known != null && known.length > 0) {
        this.decodedEmail = known;
        this.getOktaUserDetail(this.decodedEmail);
      } else {
        try {
          const email = await decodeUserEmail({
            encodedEmail: hash,
            compName: "mfaChallenge.js"
          });
          const user = await getUserId({
            email
          });
          this.decodedEmail = email;
          window.sessionStorage.setItem(hash, email);
          this.userId = user.id;
          this.handleScreens();
        } catch (e) {
          this.handleUnknowError();
        }
      }
    }
    getOktaUserDetail(email) {
      getUserId({
        email
      }).then((user) => {
        this.userId = user.id;
        this.handleScreens();
      }).catch(() => {
        this.cardType = "error";
        this.handleUnknowError();
      });
    }
    handleURLChange() {
      this.handleScreens();
      const codeScreen = this.template.querySelector("c-mfa-factor-challenge");
      if (codeScreen) codeScreen.handleInit();
    }
    handleScreens() {
      const factorId = window.localStorage.getItem("factorid");
      const factor = window.localStorage.getItem("factor");
      const detail = JSON.parse(window.localStorage.getItem("factordetail"));
      if (factorId != null && factorId.length > 0) {
        this.factorId = factorId;
        this.factor = factor;
        this.factorChallengeDetail = detail;
        this.stateToken = this.factorChallengeDetail.stateToken;
        const state = (location.hash || "").replace(/^#/, "").split("&")[0];
        if (state == null || state.length === 0) this.handleScreenSelection("factorTypeScreen");
        else {
          this.handleScreenSelection("factorChallenge");
          location.hash = encodeURIComponent(state);
        }
      } else this.handleScreenSelection("factorTypeScreen");
    }
    disconnectedCallback() {
      window.removeEventListener("hashchange", this._handler);
    }
    showCodeScreen(detail) {
      this.factorChallengeDetail = {
        ...detail
      };
      this.passcodescreen = true;
      this.invalid = false;
      this.expire = false;
      this.handleScreenSelection("factorChallenge");
      location.assign("#code");
    }
    handlefactorType(event) {
      this.factor = event.detail.factor;
      this.factorid = event.detail.id;
      this.stateToken = event.detail.factorChallenge.stateToken;
      this.showCodeScreen(event.detail.factorChallenge);
      this.showSpinner = false;
    }
    handleNewCode(event) {
      this.factor = event.detail.factortype;
      this.factorid = event.detail.factorId;
      this.stateToken = event.detail.stateToken;
      this.newChallengeFactor();
    }
    newChallengeFactor() {
      mfaChallenge({
        stateToken: this.stateToken,
        factorId: this.factorid
      }).then((r) => {
        this.factor = r.factorType;
        this.showCodeScreen(r);
      }).catch(() => {
        this.cardType = "error";
        this.handleUnknowError();
      });
    }
    newEmailChallengeFactor() {
      let factorId;
      findFactor({
        userId: this.hashingEmail
      }).then((found) => {
        if (found && found.defaultFactorId && found.defaultFactorId.length > 0) {
          this.factorid = found.defaultFactorId;
          this.factor = found.defaultFactorType;
          factorId = found.defaultFactorId;
        }
        mfaChallenge({
          stateToken: this.stateToken,
          factorId
        }).then((r) => {
          this.factor = r.factorType;
          this.showCodeScreen(r);
        }).catch(() => {
          this.cardType = "error";
          this.handleUnknowError();
        });
      });
    }
    handleScreenSelection(name) {
      const next = {};
      for (const key of Object.keys(this.screens)) next[key] = {
        ...this.screens[key],
        isActive: false
      };
      this.screens = next;
      this.screens[name].isActive = true;
    }
    redirectToLogin() {
      openSitePage("/s/scplogin?language=" + this.languageChosen);
    }
    handleUnknowError() {
      openSitePage("/s/unknown-error?language=" + this.languageChosen);
    }
    handleModal(event) {
      event.preventDefault();
      event.stopPropagation();
      this.isModalActive = event.detail;
      window.sessionStorage.setItem("isModalPopup", true);
    }
    handleSkipLink() {
      this.template.querySelector(".main-content").scrollIntoView({
        behavior: "smooth"
      });
      if (this.screens.factorTypeScreen.isActive) this.template.querySelector("c-mfa-challenge-factor-type").focusHeader();
      else if (this.screens.factorChallenge.isActive) this.template.querySelector("c-mfa-factor-challenge").focusHeader();
    }
    /*LWC compiler v9.7.1*/
  };
  registerDecorators(MfaChallenge, {
    track: {
      screens: 1
    },
    fields: ["factor", "factorid", "passcodescreen", "invalid", "expire", "hashingEmail", "userId", "decodedEmail", "showError", "cardType", "_handler", "isModalActive", "showSpinner", "languageChosen", "factorChallengeDetail", "showTemplate"]
  });
  var __lwc_component_class_internal23 = registerComponent(MfaChallenge, {
    tmpl: mfaChallenge_default2,
    sel: "c-mfa-challenge",
    apiVersion: 66
  });
  var mfaChallenge_default3 = __lwc_component_class_internal23;

  // myedd-app/modules/c/unknownError/unknownError.css
  function stylesheet20(token, useActualHostSelector, useNativeDirPseudoclass) {
    var shadowSelector = token ? "[" + token + "]" : "";
    var hostSelector = token ? "[" + token + "-host]" : "";
    var suffixToken = token ? "-" + token : "";
    return [useActualHostSelector ? ":host {" : hostSelector + " {", "--edd-primary-color: #046B99;--edd-default-font-color: #333333;--edd-primary-font-color: #FFFFFF;--edd-default-font-size: 20px;--edd-default-font-family: 'Public Sans', sans-serif;--edd-danger-color: #D24532;--edd-input-focus-color: #9746FF;--edd-secondary-button-color: #555555;--edd-understated-color: #E1F2F7;--edd-success-color: #16872E;--edd-warning-color: #FDB81E;--edd-btn-default-border-color: #555555;--edd-hover-color: #B55E00;--edd-secondary-font-family: 'Bree Serif', sans-serif;--edd-default-letter-spacing: 0.3px;--edd-default-line-height: 30px;--edd-default-line-height-mobile: 30px;}*", shadowSelector, " {font-family: var(--edd-default-font-family);font-size: var(--edd-default-font-size);color: var(--edd-default-font-color);line-height: var(--edd-default-line-height);letter-spacing: var(--edd-default-letter-spacing);}.container-fluid", shadowSelector, " {background-color: #ffffff;}.edd-form-information", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .edd-mr-bottom-header", shadowSelector, " {margin-bottom: 30px;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 45px;}.edd-mr-top-bottom", shadowSelector, " {margin-top: 30px !important;margin-bottom: 30px !important;}h1", shadowSelector, ",h2", shadowSelector, ",h3", shadowSelector, ",h4", shadowSelector, ",h5", shadowSelector, ",h6", shadowSelector, ",button", shadowSelector, ",button", shadowSelector, " label", shadowSelector, " {font-family: var(--edd-secondary-font-family);}button", shadowSelector, " label", shadowSelector, " {color: var(--edd-primary-font-color);font-weight: normal;}a", shadowSelector, " {color: var(--edd-primary-color);background-image: -webkit-linear-gradient(right, var(--edd-primary-color) 50%, transparent 50%);background-image: -moz-linear-gradient(right, var(--edd-primary-color) 50%, transparent 50%);background-image: linear-gradient(to right, var(--edd-primary-color) 50%, transparent 50%);background-repeat: repeat-x;background-size: 2px 1px;background-position: center bottom 4%;background-origin: padding-box;text-decoration: none !important;}.form-select", shadowSelector, " {background-image: url('/sfsites/c/resource/ca_icons/caret-down-solid.svg') !important;}.white-background", shadowSelector, " {background-color: #fff;}.white-text", shadowSelector, " {color: #fff;}.edd-required", shadowSelector, " {color: var(--edd-danger-color);font-weight: bold;font-size: 20px;line-height: unset;}.form-group", shadowSelector, " {margin-bottom: unset;}.left-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0 0 28px;}.center-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0 0 20px;}.edd-form", shadowSelector, " .edd-link-bottom", shadowSelector, " {padding: 0 0 35px;}.edd-body", shadowSelector, " {min-height: 600px;}.required-label", shadowSelector, " {color: var(--edd-danger-color) !important;font-weight: bold;}.slds-form-element__help", shadowSelector, ",.slds-form-element__helper", shadowSelector, " {--bs-text-opacity: 1;color: rgba(var(--bs-danger-rgb), var(--bs-text-opacity)) !important;font-family: var(--edd-default-font-family) !important;font-size: var(--edd-default-font-size) !important;}input:not([type='checkbox'], [type='radio'])", shadowSelector, ",select", shadowSelector, " {height: 60px;border-radius: 15px;border-color: #888888;border: 1px solid #888888;margin-bottom: 8px;margin-top: 8px;}.form-control:focus", shadowSelector, ",.form-select:focus", shadowSelector, " {box-shadow: unset !important;}input:focus", shadowSelector, ",.edd-input:focus", shadowSelector, " {border: 2px solid #9746FF;outline: unset !important;}.edd-btn:focus", shadowSelector, " {}.edd-password-toggle", shadowSelector, " {float: right;font-size: 20px;cursor: pointer;display: flex;align-items: center;justify-content: unset;position: relative;width: 79px;color: #006892;line-height: 18px;}.ca-gov-icon-eye", shadowSelector, ':before {content: "\\e91f";color: #006892;font-size: 30px;line-height: 45px;}.ca-gov-icon-eye-slash', shadowSelector, " {color: #006892;font-size: 30px;}.card-default", shadowSelector, " {background-color: var(--edd-default-color);}.card-understated", shadowSelector, " {background-color: var(--edd-understated-color);}.card-error", shadowSelector, " {background-color: var(--edd-danger-color);color: white !important;}.card-success", shadowSelector, " {background-color: var(--edd-success-color);color: white !important;}.card-primary", shadowSelector, " {background-color: var(--edd-primary-color);color: white !important;}.card-warning", shadowSelector, " {background-color: var(--edd-warning-color);color: #333333 !important;}.card-understated2", shadowSelector, " {background-color: var(--edd-understated-color);}.card-style", shadowSelector, " {min-height: 2.625rem;font-size: 16px;padding-top: 0.5em;}.card-body", shadowSelector, " {font-size: 16px;}.card-default-border", shadowSelector, " {border-color: var(--edd-default-color);}.card-understated-border", shadowSelector, " {border-color: var(--edd-understated-color);}.card-error-border", shadowSelector, " {border-color: var(--edd-danger-color);}.card-success-border", shadowSelector, " {border-color: var(--edd-success-color);}.card-primary-border", shadowSelector, " {border-color: #17A2B8;}.card-warning-border", shadowSelector, " {border-color: var(--edd-warning-color);}.card-understated2-border", shadowSelector, " {border-color: var(--edd-understated-color);}.padding-after-icon", shadowSelector, " {padding-right: 0.5rem;}.edd-btn", shadowSelector, " {border-radius: 15px;min-height: 60px;padding: 15px 22px;}.edd-btn", shadowSelector, ",.edd-btn-large", shadowSelector, " {width: 100%;font-size: 21px;}.btn:focus", shadowSelector, " {border: none;}.edd-btn-primary", shadowSelector, " {color: var(--edd-primary-font-color);background-color: var(--edd-primary-color);border: 1px solid var(--edd-primary-color);}.edd-btn-primary:hover", shadowSelector, " {color: #fff;background-color: #035376;border: 1px solid #035376;}.edd-btn-secondary", shadowSelector, " {color: var(--edd-secondary-button-color);background-color: whitesmoke;border: 1px solid var(--edd-secondary-button-color);}.edd-btn-secondary:hover", shadowSelector, " {color: #02374e;background-color: #fff;border: 1px solid#000;}button", shadowSelector, " .edd-icon", shadowSelector, " {color: #ffff;font-size: 30px !important;padding-right: 13px;}.valid", shadowSelector, ",.valid", shadowSelector, " i", shadowSelector, ",.valid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-success-color);}.invalid", shadowSelector, ",.invalid", shadowSelector, " i", shadowSelector, ",.invalid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-danger-color);}@media only screen and (min-width : 300px) {.left-div-form", shadowSelector, " {margin: 31px 0 50px;}.bottom-footer", shadowSelector, " {text-align: center;}}@media only screen and (max-width : 400px) {.edd-btn", shadowSelector, " label", shadowSelector, " {word-break: break-word;}}@media only screen and (min-width : 768px) {.left-div-form", shadowSelector, " {margin: 42px 0 50px;}.edd-btn", shadowSelector, " {min-width: 8.125rem;width: auto;}.edd-btn-large", shadowSelector, " {min-height: 44px;height: auto;min-width: 220px;width: auto;}.bottom-footer", shadowSelector, " {text-align: start;}.help-links", shadowSelector, " li", shadowSelector, " {padding-right: 30px;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-right: 1rem !important;margin-bottom: 0.5rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-left: 1rem !important;margin-bottom: 0.5rem !important;}}@media only screen and (min-width : 1200px) {.button-style", shadowSelector, " {width: 30%;}.left-div-form", shadowSelector, " {margin: 40px 0 50px;}.w-max-content", shadowSelector, " {width: max-content;}}@media only screen and (min-width : 1440px) {.button-style", shadowSelector, " {width: 30%;}.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 9.5em 0em !important;}.left-div-form", shadowSelector, " {margin: 40px 0 50px;}ul.navbar-nav", shadowSelector, " li", shadowSelector, " {padding: 0em 2em 0em 2em;}.nav-icon", shadowSelector, " {font-size: 32px;}}@media screen and (max-width : 1680px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 8.4em 0em !important;}}@media screen and (max-width : 1440px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 5.5em 0em !important;}}@media screen and (max-width : 1366px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 4.5em 0em !important;}}@media screen and (max-width : 1280px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 1em 0em !important;}}@media screen and (max-width : 768px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0px 28px 0px 28px !important;}.help-links", shadowSelector, " {text-align: center;}.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, "::after {content: '|';padding: 5px;color: #fff;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 35px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 25px;}}@media screen and (min-width : 769px) {.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 45px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .language-link-div.edd-mr-bottom", shadowSelector, " {margin-bottom: 26px;}}@media only screen and (width:768px) {.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, "::after {content: '';}}input", shadowSelector, "::-ms-reveal {display: none;}.message-header", shadowSelector, " {font-size: 28.8px;}.message-body", shadowSelector, " {line-height: 40px;letter-spacing: 0.3px;}.edd-input-error", shadowSelector, " {box-sizing: border-box;border: 2px solid var(--edd-danger-color) !important;}@media only screen and (width:768px) {", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 18px !important;}}", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 20px !important;--lwc-heightInput: 60px !important;--slds-c-input-radius-border: 15px !important;--slds-c-input-color-border: #888888 !important;--lwc-colorBorderError: var(--edd-danger-color) !important;}", useActualHostSelector ? ":host .selectQuestion-combo" : hostSelector + " .selectQuestion-combo", shadowSelector, " {--slds-c-input-shadow: unset !important;}.icon-bgcolor", shadowSelector, " {background-color: #daa520;}.iconspace", shadowSelector, " {padding-right: 5px;}.pt-30", shadowSelector, " {padding-top: 30px;}.ft-inherit", shadowSelector, " {font-size: inherit;line-height: inherit;letter-spacing: inherit;}h1", shadowSelector, " {font-size: 36px;line-height: 44px;letter-spacing: 0.3px;}.help-text", shadowSelector, ",.intro-text", shadowSelector, ",.help-text", shadowSelector, ">*", shadowSelector, ",.intro-text", shadowSelector, ">*", shadowSelector, " {font-size: 24px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ",.body-text", shadowSelector, ",.body-text", shadowSelector, ">*", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}button", shadowSelector, ",button", shadowSelector, " label", shadowSelector, " {font-size: 21px;line-height: 26px;letter-spacing: 0.7px;}.req-text", shadowSelector, ",.req-text", shadowSelector, " *", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}@media only screen and (max-width : 769px) {h1", shadowSelector, " {font-size: 32px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ", .help-text", shadowSelector, ", .intro-text", shadowSelector, ", .body-text", shadowSelector, ", .help-text", shadowSelector, ">*", shadowSelector, ", .intro-text", shadowSelector, ">*", shadowSelector, ", .body-text", shadowSelector, ">*", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.1px;}.edd-grp-btn-bottom", shadowSelector, " {margin-bottom: 1rem;}}.form-control-label", shadowSelector, " {line-height: 30px;}.text-danger", shadowSelector, " {color: #D24532 !important;line-height: 24px;}.skip-link", shadowSelector, " {position: absolute;top: -2px;z-index: 9999;font-size: 15px;margin-left: 10px;background: #fffbfb;border-bottom-right-radius: 5px;padding: 0 8px;left: 50% !important;transform: translate(-50%, -100%);clip: unset;border-bottom-left-radius: 5px;}.skip-link:focus", shadowSelector, " {transform: translate(-50%, 0%);}.skip-link:hover", shadowSelector, " {color: var(--edd-default-font-color);text-decoration: underline !important;}h1:focus-visible", shadowSelector, " {outline: unset;}.main-content", shadowSelector, ' {min-height: unset;}[type="checkbox"]:not(:checked)', shadowSelector, ',[type="checkbox"]:checked', shadowSelector, ' {position: absolute;left: -9999px;}[type="checkbox"]:not(:checked)', shadowSelector, "+label", shadowSelector, ',[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, ' {display: inline-block;margin-left: 0.5rem;}[type="checkbox"]:not(:checked)', shadowSelector, "+label", shadowSelector, ':before,[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, `:before {content: '';position: absolute;left: 0px;top: 7px;width: 25px;height: 25px;border: 2px solid #888888;background: #ffffff;border-radius: 2px;box-shadow: inset 0 1px 3px rgba(0, 0, 0, .1);}[type="checkbox"]:not(:checked)`, shadowSelector, "+label", shadowSelector, ':after,[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, `:after {content: '';position: absolute;top: 9px;left: 8px;font-size: 20px;line-height: 1.2;color: #0070D2;transition: all .2s;font-weight: bold;transform: rotate(45deg) !important;height: 15px;width: 9px;border-bottom: 4px solid #0070D2;border-right: 4px solid #0070D2;}[type="checkbox"]:not(:checked)`, shadowSelector, "+label", shadowSelector, ':after {opacity: 0;transform: scale(0);}[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, ':after {opacity: 1;transform: scale(1);}[type="checkbox"]:disabled:not(:checked)', shadowSelector, "+label", shadowSelector, ':before,[type="checkbox"]:disabled:checked', shadowSelector, "+label", shadowSelector, ':before {box-shadow: none;border-color: #888888;background-color: #dddddd;}[type="checkbox"]:disabled:checked', shadowSelector, "+label", shadowSelector, ':after {color: #999999;}[type="checkbox"]:disabled', shadowSelector, "+label", shadowSelector, " {color: #aaaaaa;}.noBottomMargin", shadowSelector, " {margin-bottom: 0 !important;}"].join("");
  }
  var unknownError_default = [stylesheet20];

  // myedd-app/modules/c/message/message.css
  function stylesheet21(token, useActualHostSelector, useNativeDirPseudoclass) {
    var shadowSelector = token ? "[" + token + "]" : "";
    var hostSelector = token ? "[" + token + "-host]" : "";
    var suffixToken = token ? "-" + token : "";
    return [useActualHostSelector ? ":host {" : hostSelector + " {", "--edd-primary-color: #046B99;--edd-default-font-color: #333333;--edd-primary-font-color: #FFFFFF;--edd-default-font-size: 20px;--edd-default-font-family: 'Public Sans', sans-serif;--edd-danger-color: #D24532;--edd-input-focus-color: #9746FF;--edd-secondary-button-color: #555555;--edd-understated-color: #E1F2F7;--edd-success-color: #16872E;--edd-warning-color: #FDB81E;--edd-btn-default-border-color: #555555;--edd-hover-color: #B55E00;--edd-secondary-font-family: 'Bree Serif', sans-serif;--edd-default-letter-spacing: 0.3px;--edd-default-line-height: 30px;--edd-default-line-height-mobile: 30px;}*", shadowSelector, " {font-family: var(--edd-default-font-family);font-size: var(--edd-default-font-size);color: var(--edd-default-font-color);line-height: var(--edd-default-line-height);letter-spacing: var(--edd-default-letter-spacing);}.container-fluid", shadowSelector, " {background-color: #ffffff;}.edd-form-information", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .edd-mr-bottom-header", shadowSelector, " {margin-bottom: 30px;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 45px;}.edd-mr-top-bottom", shadowSelector, " {margin-top: 30px !important;margin-bottom: 30px !important;}h1", shadowSelector, ",h2", shadowSelector, ",h3", shadowSelector, ",h4", shadowSelector, ",h5", shadowSelector, ",h6", shadowSelector, ",button", shadowSelector, ",button", shadowSelector, " label", shadowSelector, " {font-family: var(--edd-secondary-font-family);}button", shadowSelector, " label", shadowSelector, " {color: var(--edd-primary-font-color);font-weight: normal;}a", shadowSelector, " {color: var(--edd-primary-color);background-image: -webkit-linear-gradient(right, var(--edd-primary-color) 50%, transparent 50%);background-image: -moz-linear-gradient(right, var(--edd-primary-color) 50%, transparent 50%);background-image: linear-gradient(to right, var(--edd-primary-color) 50%, transparent 50%);background-repeat: repeat-x;background-size: 2px 1px;background-position: center bottom 4%;background-origin: padding-box;text-decoration: none !important;}.form-select", shadowSelector, " {background-image: url('/sfsites/c/resource/ca_icons/caret-down-solid.svg') !important;}.white-background", shadowSelector, " {background-color: #fff;}.white-text", shadowSelector, " {color: #fff;}.edd-required", shadowSelector, " {color: var(--edd-danger-color);font-weight: bold;font-size: 20px;line-height: unset;}.form-group", shadowSelector, " {margin-bottom: unset;}.left-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0 0 28px;}.center-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0 0 20px;}.edd-form", shadowSelector, " .edd-link-bottom", shadowSelector, " {padding: 0 0 35px;}.edd-body", shadowSelector, " {min-height: 600px;}.required-label", shadowSelector, " {color: var(--edd-danger-color) !important;font-weight: bold;}.slds-form-element__help", shadowSelector, ",.slds-form-element__helper", shadowSelector, " {--bs-text-opacity: 1;color: rgba(var(--bs-danger-rgb), var(--bs-text-opacity)) !important;font-family: var(--edd-default-font-family) !important;font-size: var(--edd-default-font-size) !important;}input:not([type='checkbox'], [type='radio'])", shadowSelector, ",select", shadowSelector, " {height: 60px;border-radius: 15px;border-color: #888888;border: 1px solid #888888;margin-bottom: 8px;margin-top: 8px;}.form-control:focus", shadowSelector, ",.form-select:focus", shadowSelector, " {box-shadow: unset !important;}input:focus", shadowSelector, ",.edd-input:focus", shadowSelector, " {border: 2px solid #9746FF;outline: unset !important;}.edd-btn:focus", shadowSelector, " {}.edd-password-toggle", shadowSelector, " {float: right;font-size: 20px;cursor: pointer;display: flex;align-items: center;justify-content: unset;position: relative;width: 79px;color: #006892;line-height: 18px;}.ca-gov-icon-eye", shadowSelector, ':before {content: "\\e91f";color: #006892;font-size: 30px;line-height: 45px;}.ca-gov-icon-eye-slash', shadowSelector, " {color: #006892;font-size: 30px;}.card-default", shadowSelector, " {background-color: var(--edd-default-color);}.card-understated", shadowSelector, " {background-color: var(--edd-understated-color);}.card-error", shadowSelector, " {background-color: var(--edd-danger-color);color: white !important;}.card-success", shadowSelector, " {background-color: var(--edd-success-color);color: white !important;}.card-primary", shadowSelector, " {background-color: var(--edd-primary-color);color: white !important;}.card-warning", shadowSelector, " {background-color: var(--edd-warning-color);color: #333333 !important;}.card-understated2", shadowSelector, " {background-color: var(--edd-understated-color);}.card-style", shadowSelector, " {min-height: 2.625rem;font-size: 16px;padding-top: 0.5em;}.card-body", shadowSelector, " {font-size: 16px;}.card-default-border", shadowSelector, " {border-color: var(--edd-default-color);}.card-understated-border", shadowSelector, " {border-color: var(--edd-understated-color);}.card-error-border", shadowSelector, " {border-color: var(--edd-danger-color);}.card-success-border", shadowSelector, " {border-color: var(--edd-success-color);}.card-primary-border", shadowSelector, " {border-color: #17A2B8;}.card-warning-border", shadowSelector, " {border-color: var(--edd-warning-color);}.card-understated2-border", shadowSelector, " {border-color: var(--edd-understated-color);}.padding-after-icon", shadowSelector, " {padding-right: 0.5rem;}.edd-btn", shadowSelector, " {border-radius: 15px;min-height: 60px;padding: 15px 22px;}.edd-btn", shadowSelector, ",.edd-btn-large", shadowSelector, " {width: 100%;font-size: 21px;}.btn:focus", shadowSelector, " {border: none;}.edd-btn-primary", shadowSelector, " {color: var(--edd-primary-font-color);background-color: var(--edd-primary-color);border: 1px solid var(--edd-primary-color);}.edd-btn-primary:hover", shadowSelector, " {color: #fff;background-color: #035376;border: 1px solid #035376;}.edd-btn-secondary", shadowSelector, " {color: var(--edd-secondary-button-color);background-color: whitesmoke;border: 1px solid var(--edd-secondary-button-color);}.edd-btn-secondary:hover", shadowSelector, " {color: #02374e;background-color: #fff;border: 1px solid#000;}button", shadowSelector, " .edd-icon", shadowSelector, " {color: #ffff;font-size: 30px !important;padding-right: 13px;}.valid", shadowSelector, ",.valid", shadowSelector, " i", shadowSelector, ",.valid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-success-color);}.invalid", shadowSelector, ",.invalid", shadowSelector, " i", shadowSelector, ",.invalid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-danger-color);}@media only screen and (min-width : 300px) {.left-div-form", shadowSelector, " {margin: 31px 0 50px;}.bottom-footer", shadowSelector, " {text-align: center;}}@media only screen and (max-width : 400px) {.edd-btn", shadowSelector, " label", shadowSelector, " {word-break: break-word;}}@media only screen and (min-width : 768px) {.left-div-form", shadowSelector, " {margin: 42px 0 50px;}.edd-btn", shadowSelector, " {min-width: 8.125rem;width: auto;}.edd-btn-large", shadowSelector, " {min-height: 44px;height: auto;min-width: 220px;width: auto;}.bottom-footer", shadowSelector, " {text-align: start;}.help-links", shadowSelector, " li", shadowSelector, " {padding-right: 30px;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-right: 1rem !important;margin-bottom: 0.5rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-left: 1rem !important;margin-bottom: 0.5rem !important;}}@media only screen and (min-width : 1200px) {.button-style", shadowSelector, " {width: 30%;}.left-div-form", shadowSelector, " {margin: 40px 0 50px;}.w-max-content", shadowSelector, " {width: max-content;}}@media only screen and (min-width : 1440px) {.button-style", shadowSelector, " {width: 30%;}.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 9.5em 0em !important;}.left-div-form", shadowSelector, " {margin: 40px 0 50px;}ul.navbar-nav", shadowSelector, " li", shadowSelector, " {padding: 0em 2em 0em 2em;}.nav-icon", shadowSelector, " {font-size: 32px;}}@media screen and (max-width : 1680px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 8.4em 0em !important;}}@media screen and (max-width : 1440px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 5.5em 0em !important;}}@media screen and (max-width : 1366px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 4.5em 0em !important;}}@media screen and (max-width : 1280px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 1em 0em !important;}}@media screen and (max-width : 768px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0px 28px 0px 28px !important;}.help-links", shadowSelector, " {text-align: center;}.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, "::after {content: '|';padding: 5px;color: #fff;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 35px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 25px;}}@media screen and (min-width : 769px) {.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 45px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .language-link-div.edd-mr-bottom", shadowSelector, " {margin-bottom: 26px;}}@media only screen and (width:768px) {.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, "::after {content: '';}}input", shadowSelector, "::-ms-reveal {display: none;}.message-header", shadowSelector, " {font-size: 28.8px;}.message-body", shadowSelector, " {line-height: 40px;letter-spacing: 0.3px;}.edd-input-error", shadowSelector, " {box-sizing: border-box;border: 2px solid var(--edd-danger-color) !important;}@media only screen and (width:768px) {", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 18px !important;}}", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 20px !important;--lwc-heightInput: 60px !important;--slds-c-input-radius-border: 15px !important;--slds-c-input-color-border: #888888 !important;--lwc-colorBorderError: var(--edd-danger-color) !important;}", useActualHostSelector ? ":host .selectQuestion-combo" : hostSelector + " .selectQuestion-combo", shadowSelector, " {--slds-c-input-shadow: unset !important;}.icon-bgcolor", shadowSelector, " {background-color: #daa520;}.iconspace", shadowSelector, " {padding-right: 5px;}.pt-30", shadowSelector, " {padding-top: 30px;}.ft-inherit", shadowSelector, " {font-size: inherit;line-height: inherit;letter-spacing: inherit;}h1", shadowSelector, " {font-size: 36px;line-height: 44px;letter-spacing: 0.3px;}.help-text", shadowSelector, ",.intro-text", shadowSelector, ",.help-text", shadowSelector, ">*", shadowSelector, ",.intro-text", shadowSelector, ">*", shadowSelector, " {font-size: 24px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ",.body-text", shadowSelector, ",.body-text", shadowSelector, ">*", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}button", shadowSelector, ",button", shadowSelector, " label", shadowSelector, " {font-size: 21px;line-height: 26px;letter-spacing: 0.7px;}.req-text", shadowSelector, ",.req-text", shadowSelector, " *", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}@media only screen and (max-width : 769px) {h1", shadowSelector, " {font-size: 32px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ", .help-text", shadowSelector, ", .intro-text", shadowSelector, ", .body-text", shadowSelector, ", .help-text", shadowSelector, ">*", shadowSelector, ", .intro-text", shadowSelector, ">*", shadowSelector, ", .body-text", shadowSelector, ">*", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.1px;}.edd-grp-btn-bottom", shadowSelector, " {margin-bottom: 1rem;}}.form-control-label", shadowSelector, " {line-height: 30px;}.text-danger", shadowSelector, " {color: #D24532 !important;line-height: 24px;}.skip-link", shadowSelector, " {position: absolute;top: -2px;z-index: 9999;font-size: 15px;margin-left: 10px;background: #fffbfb;border-bottom-right-radius: 5px;padding: 0 8px;left: 50% !important;transform: translate(-50%, -100%);clip: unset;border-bottom-left-radius: 5px;}.skip-link:focus", shadowSelector, " {transform: translate(-50%, 0%);}.skip-link:hover", shadowSelector, " {color: var(--edd-default-font-color);text-decoration: underline !important;}h1:focus-visible", shadowSelector, " {outline: unset;}.main-content", shadowSelector, ' {min-height: unset;}[type="checkbox"]:not(:checked)', shadowSelector, ',[type="checkbox"]:checked', shadowSelector, ' {position: absolute;left: -9999px;}[type="checkbox"]:not(:checked)', shadowSelector, "+label", shadowSelector, ',[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, ' {display: inline-block;margin-left: 0.5rem;}[type="checkbox"]:not(:checked)', shadowSelector, "+label", shadowSelector, ':before,[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, `:before {content: '';position: absolute;left: 0px;top: 7px;width: 25px;height: 25px;border: 2px solid #888888;background: #ffffff;border-radius: 2px;box-shadow: inset 0 1px 3px rgba(0, 0, 0, .1);}[type="checkbox"]:not(:checked)`, shadowSelector, "+label", shadowSelector, ':after,[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, `:after {content: '';position: absolute;top: 9px;left: 8px;font-size: 20px;line-height: 1.2;color: #0070D2;transition: all .2s;font-weight: bold;transform: rotate(45deg) !important;height: 15px;width: 9px;border-bottom: 4px solid #0070D2;border-right: 4px solid #0070D2;}[type="checkbox"]:not(:checked)`, shadowSelector, "+label", shadowSelector, ':after {opacity: 0;transform: scale(0);}[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, ':after {opacity: 1;transform: scale(1);}[type="checkbox"]:disabled:not(:checked)', shadowSelector, "+label", shadowSelector, ':before,[type="checkbox"]:disabled:checked', shadowSelector, "+label", shadowSelector, ':before {box-shadow: none;border-color: #888888;background-color: #dddddd;}[type="checkbox"]:disabled:checked', shadowSelector, "+label", shadowSelector, ':after {color: #999999;}[type="checkbox"]:disabled', shadowSelector, "+label", shadowSelector, " {color: #aaaaaa;}.noBottomMargin", shadowSelector, " {margin-bottom: 0 !important;}"].join("");
  }
  var message_default = [stylesheet21];

  // myedd-app/modules/c/message/message.html
  var $fragment121 = parseFragment`<div class="edd-mr-bottom${0}"${2}><h1 class="comp-header${0}" data-id="skip-content"${2}>${"t2"}</h1></div>`;
  var $fragment216 = parseFragment`<a href="javascript:void(0)" class="body-text${0}"${2}>${"t1"}</a>`;
  var $fragment312 = parseFragment`<div${3}><a href="javascript:void(0)" class="body-text${0}"${2}>${"t2"}</a></div>`;
  var stc020 = {
    classMap: {
      "edd-form-information": true
    },
    key: 0
  };
  var stc118 = {
    classMap: {
      "edd-mr-bottom": true
    },
    key: 3
  };
  var stc212 = {
    classMap: {
      "intro-text": true
    },
    key: 4
  };
  var stc312 = {
    classMap: {
      "edd-form-information": true
    },
    key: 8
  };
  var stc412 = {
    classMap: {
      "edd-mr-bottom": true
    },
    key: 9
  };
  var stc511 = {
    key: 10
  };
  function tmpl24($api, $cmp, $slotset, $ctx) {
    const { d: api_dynamic_text, sp: api_static_part, st: api_static_fragment, c: api_custom_element, t: api_text, h: api_element, b: api_bind } = $api;
    const { _m0, _m1, _m2, _m3 } = $ctx;
    return [api_element("div", stc020, [api_static_fragment($fragment121, 2, [api_static_part(2, null, api_dynamic_text($cmp.header))]), api_element("div", stc118, [api_element("p", stc212, [api_custom_element("lightning-formatted-rich-text", formattedRichText_default3, {
      props: {
        "value": $cmp.body
      },
      key: 5
    }), api_text("\xA0")]), $cmp.contactUs ? api_static_fragment($fragment216, 7, [api_static_part(0, {
      on: _m1 || ($ctx._m1 = {
        "click": api_bind($cmp.navigateToAuthentication)
      })
    }, null), api_static_part(1, null, api_dynamic_text($cmp.anchorLabel))]) : null])]), api_element("div", stc312, [api_element("div", stc412, [$cmp.showButton ? api_element("div", stc511, [api_custom_element("c-button", button_default3, {
      props: {
        "type": $cmp.btnType,
        "name": $cmp.btnName,
        "icon": $cmp.btnIcon,
        "label": $cmp.btnLabel
      },
      key: 11,
      on: _m2 || ($ctx._m2 = {
        "click": api_bind($cmp.handleSubmit)
      })
    })]) : null])]), $cmp.showLink ? api_static_fragment($fragment312, 13, [api_static_part(1, {
      on: _m3 || ($ctx._m3 = {
        "click": api_bind($cmp.navigateToAuthentication)
      })
    }, null), api_static_part(2, null, api_dynamic_text($cmp.anchorLabel))]) : null];
  }
  var message_default2 = registerTemplate(tmpl24);
  tmpl24.stylesheets = [];
  tmpl24.stylesheetToken = "lwc-2ect7th10d5";
  if (message_default) {
    tmpl24.stylesheets.push.apply(tmpl24.stylesheets, message_default);
  }
  if (empty_scoped_default) {
    tmpl24.stylesheets.push.apply(tmpl24.stylesheets, empty_scoped_default);
  }
  freezeTemplate(tmpl24);

  // myedd-app/modules/c/message/message.js
  var Message = class extends LightningElement {
    constructor(...args) {
      super(...args);
      this.type = void 0;
      this.label = void 0;
      this.name = void 0;
      this.icon = void 0;
      this.header = void 0;
      this.body = void 0;
      this.showLink = void 0;
      this.anchorLabel = void 0;
      this.factorType = void 0;
      this.factorId = void 0;
      this.contactUs = false;
      this.messageHeader = void 0;
      this.messageBody = void 0;
      this.btnType = void 0;
      this.btnName = void 0;
      this.btnIcon = void 0;
      this.btnLabel = void 0;
      this.showButton = false;
    }
    connectedCallback() {
      this.messageHeader = "message-header comp-header";
      this.messageBody = "message-body";
      if (this.type) this.showButton = true;
      this.btnType = this.type;
      this.btnName = this.name;
      this.btnIcon = this.icon;
      this.btnLabel = this.label;
    }
    renderedCallback() {
      const header = this.template.querySelector(".comp-header");
      if (header != null) document.title = header.innerHTML;
    }
    navigateToAuthentication() {
      this.dispatchEvent(new CustomEvent("redirecttooptionscreen"));
    }
    handleSubmit() {
      if (this.factorId && this.factorType) this.eventDispatch();
      else this.dispatchEvent(new CustomEvent("submit"));
    }
    eventDispatch() {
      this.dispatchEvent(new CustomEvent("resendnewcode", {
        detail: {
          factorId: this.factorId,
          factortype: this.factorType
        }
      }));
    }
    focusHeader() {
      const header = this.template.querySelector('h1[data-id="skip-content"]');
      if (header !== null) {
        header.focus();
        this.skipLinkTriggered = true;
      }
    }
    /*LWC compiler v9.7.1*/
  };
  registerDecorators(Message, {
    publicProps: {
      type: {
        config: 0
      },
      label: {
        config: 0
      },
      name: {
        config: 0
      },
      icon: {
        config: 0
      },
      header: {
        config: 0
      },
      body: {
        config: 0
      },
      showLink: {
        config: 0
      },
      anchorLabel: {
        config: 0
      },
      factorType: {
        config: 0
      },
      factorId: {
        config: 0
      },
      contactUs: {
        config: 0
      }
    },
    publicMethods: ["focusHeader"],
    fields: ["messageHeader", "messageBody", "btnType", "btnName", "btnIcon", "btnLabel", "showButton"]
  });
  var __lwc_component_class_internal24 = registerComponent(Message, {
    tmpl: message_default2,
    sel: "c-message",
    apiVersion: 66
  });
  var message_default3 = __lwc_component_class_internal24;

  // myedd-app/modules/c/unknownError/unknownError.html
  var $fragment124 = parseFragment`<a href="javascript:void(0)" class="skip-link${0}"${2}>Skip to Main Content</a>`;
  var stc021 = {
    props: {
      "pageName": "unknownError"
    },
    key: 2
  };
  var stc119 = {
    classMap: {
      "container-fluid": true,
      "white-background": true,
      "main-content": true
    },
    key: 3
  };
  var stc213 = {
    classMap: {
      "row": true,
      "justify-content-md-center": true,
      "edd-body": true
    },
    key: 4
  };
  var stc313 = {
    classMap: {
      "col": true,
      "col-lg-6": true,
      "center-div": true
    },
    key: 5
  };
  var stc413 = {
    classMap: {
      "left-div-form": true
    },
    key: 6
  };
  var stc512 = {
    classMap: {
      "edd-form-information": true
    },
    key: 7
  };
  var stc68 = {
    classMap: {
      "edd-mr-bottom-header": true
    },
    key: 8
  };
  var stc77 = {
    key: 10
  };
  function tmpl25($api, $cmp, $slotset, $ctx) {
    const { b: api_bind, sp: api_static_part, st: api_static_fragment, c: api_custom_element, h: api_element } = $api;
    const { _m0, _m1, _m2 } = $ctx;
    return [api_static_fragment($fragment124, 1, [api_static_part(0, {
      on: _m1 || ($ctx._m1 = {
        "click": api_bind($cmp.handleSkipLink)
      })
    }, null)]), api_custom_element("c-global-header", globalHeader_default3, stc021), api_element("div", stc119, [api_element("div", stc213, [api_element("div", stc313, [api_element("div", stc413, [api_element("div", stc512, [api_element("div", stc68, [api_custom_element("c-message", message_default3, {
      props: {
        "anchorLabel": $cmp.label.Registration_ContactUs,
        "header": $cmp.label.ForgotPassword_Failed,
        "body": $cmp.label.Unknown_Error_Screen_Msg,
        "type": "primary",
        "label": $cmp.label.Go_Back,
        "name": $cmp.label.Go_Back
      },
      key: 9,
      on: _m2 || ($ctx._m2 = {
        "redirecttooptionscreen": api_bind($cmp.handleContactUs),
        "submit": api_bind($cmp.redirectToHome)
      })
    })])])])])])]), api_custom_element("c-global-footer", globalFooter_default3, stc77)];
  }
  var unknownError_default2 = registerTemplate(tmpl25);
  tmpl25.stylesheets = [];
  tmpl25.stylesheetToken = "lwc-1cui1tnmrov";
  if (unknownError_default) {
    tmpl25.stylesheets.push.apply(tmpl25.stylesheets, unknownError_default);
  }
  if (empty_scoped_default) {
    tmpl25.stylesheets.push.apply(tmpl25.stylesheets, empty_scoped_default);
  }
  freezeTemplate(tmpl25);

  // myedd-app/modules/c/unknownError/unknownError.js
  var UnknownError = class extends LightningElement {
    constructor(...args) {
      super(...args);
      this.label = {
        ForgotPassword_Failed: labels_default.ForgotPassword_Failed,
        Unknown_Error_Screen_Msg: labels_default.Unknown_Error_Screen_Msg,
        Go_Back: labels_default.Go_Back,
        Registration_ContactUs: labels_default.Registration_ContactUs,
        EDD_Contact_EDD_EN: labels_default.EDD_Contact_EDD_EN,
        EDD_Contact_EDD_ES: labels_default.EDD_Contact_EDD_ES
      };
      this.languageChosen = void 0;
      this.status = void 0;
      this.enrollMfaPage = window.localStorage.getItem("enrollMfa");
    }
    connectedCallback() {
      const language = new URL(location.href).searchParams.get("language");
      this.languageChosen = language != null && language.length > 0 ? language : "en_US";
    }
    // "Go Back" returns to login, or to the verification setup page that failed.
    redirectToHome() {
      window.localStorage.removeItem("enrollMfa");
      if (location.href.includes("enrolledFailed")) {
        const back = new URL(this.enrollMfaPage);
        back.searchParams.set("language", this.languageChosen);
        window.open(back.href, "_self");
      } else openSitePage("/s/scplogin?language=" + this.languageChosen);
    }
    handleContactUs() {
      window.open(this.languageChosen === "es" ? this.label.EDD_Contact_EDD_ES : this.label.EDD_Contact_EDD_EN, "_self");
    }
    handleSkipLink() {
      this.template.querySelector(".main-content").scrollIntoView({
        behavior: "smooth"
      });
      const message = this.template.querySelector("c-message");
      if (message !== null) message.focusHeader();
    }
    /*LWC compiler v9.7.1*/
  };
  registerDecorators(UnknownError, {
    fields: ["label", "languageChosen", "status", "enrollMfaPage"]
  });
  var __lwc_component_class_internal25 = registerComponent(UnknownError, {
    tmpl: unknownError_default2,
    sel: "c-unknown-error",
    apiVersion: 66
  });
  var unknownError_default3 = __lwc_component_class_internal25;

  // myedd-app/modules/c/accountLockedOut/accountLockedOut.css
  function stylesheet22(token, useActualHostSelector, useNativeDirPseudoclass) {
    var shadowSelector = token ? "[" + token + "]" : "";
    var hostSelector = token ? "[" + token + "-host]" : "";
    var suffixToken = token ? "-" + token : "";
    return [useActualHostSelector ? ":host {" : hostSelector + " {", "--edd-primary-color: #046B99;--edd-default-font-color: #333333;--edd-primary-font-color: #FFFFFF;--edd-default-font-size: 20px;--edd-default-font-family: 'Public Sans', sans-serif;--edd-danger-color: #D24532;--edd-input-focus-color: #9746FF;--edd-secondary-button-color: #555555;--edd-understated-color: #E1F2F7;--edd-success-color: #16872E;--edd-warning-color: #FDB81E;--edd-btn-default-border-color: #555555;--edd-hover-color: #B55E00;--edd-secondary-font-family: 'Bree Serif', sans-serif;--edd-default-letter-spacing: 0.3px;--edd-default-line-height: 30px;--edd-default-line-height-mobile: 30px;}*", shadowSelector, " {font-family: var(--edd-default-font-family);font-size: var(--edd-default-font-size);color: var(--edd-default-font-color);line-height: var(--edd-default-line-height);letter-spacing: var(--edd-default-letter-spacing);}.container-fluid", shadowSelector, " {background-color: #ffffff;}.edd-form-information", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .edd-mr-bottom-header", shadowSelector, " {margin-bottom: 30px;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 45px;}.edd-mr-top-bottom", shadowSelector, " {margin-top: 30px !important;margin-bottom: 30px !important;}h1", shadowSelector, ",h2", shadowSelector, ",h3", shadowSelector, ",h4", shadowSelector, ",h5", shadowSelector, ",h6", shadowSelector, ",button", shadowSelector, ",button", shadowSelector, " label", shadowSelector, " {font-family: var(--edd-secondary-font-family);}button", shadowSelector, " label", shadowSelector, " {color: var(--edd-primary-font-color);font-weight: normal;}a", shadowSelector, " {color: var(--edd-primary-color);background-image: -webkit-linear-gradient(right, var(--edd-primary-color) 50%, transparent 50%);background-image: -moz-linear-gradient(right, var(--edd-primary-color) 50%, transparent 50%);background-image: linear-gradient(to right, var(--edd-primary-color) 50%, transparent 50%);background-repeat: repeat-x;background-size: 2px 1px;background-position: center bottom 4%;background-origin: padding-box;text-decoration: none !important;}.form-select", shadowSelector, " {background-image: url('/sfsites/c/resource/ca_icons/caret-down-solid.svg') !important;}.white-background", shadowSelector, " {background-color: #fff;}.white-text", shadowSelector, " {color: #fff;}.edd-required", shadowSelector, " {color: var(--edd-danger-color);font-weight: bold;font-size: 20px;line-height: unset;}.form-group", shadowSelector, " {margin-bottom: unset;}.left-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0 0 28px;}.center-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0 0 20px;}.edd-form", shadowSelector, " .edd-link-bottom", shadowSelector, " {padding: 0 0 35px;}.edd-body", shadowSelector, " {min-height: 600px;}.required-label", shadowSelector, " {color: var(--edd-danger-color) !important;font-weight: bold;}.slds-form-element__help", shadowSelector, ",.slds-form-element__helper", shadowSelector, " {--bs-text-opacity: 1;color: rgba(var(--bs-danger-rgb), var(--bs-text-opacity)) !important;font-family: var(--edd-default-font-family) !important;font-size: var(--edd-default-font-size) !important;}input:not([type='checkbox'], [type='radio'])", shadowSelector, ",select", shadowSelector, " {height: 60px;border-radius: 15px;border-color: #888888;border: 1px solid #888888;margin-bottom: 8px;margin-top: 8px;}.form-control:focus", shadowSelector, ",.form-select:focus", shadowSelector, " {box-shadow: unset !important;}input:focus", shadowSelector, ",.edd-input:focus", shadowSelector, " {border: 2px solid #9746FF;outline: unset !important;}.edd-btn:focus", shadowSelector, " {}.edd-password-toggle", shadowSelector, " {float: right;font-size: 20px;cursor: pointer;display: flex;align-items: center;justify-content: unset;position: relative;width: 79px;color: #006892;line-height: 18px;}.ca-gov-icon-eye", shadowSelector, ':before {content: "\\e91f";color: #006892;font-size: 30px;line-height: 45px;}.ca-gov-icon-eye-slash', shadowSelector, " {color: #006892;font-size: 30px;}.card-default", shadowSelector, " {background-color: var(--edd-default-color);}.card-understated", shadowSelector, " {background-color: var(--edd-understated-color);}.card-error", shadowSelector, " {background-color: var(--edd-danger-color);color: white !important;}.card-success", shadowSelector, " {background-color: var(--edd-success-color);color: white !important;}.card-primary", shadowSelector, " {background-color: var(--edd-primary-color);color: white !important;}.card-warning", shadowSelector, " {background-color: var(--edd-warning-color);color: #333333 !important;}.card-understated2", shadowSelector, " {background-color: var(--edd-understated-color);}.card-style", shadowSelector, " {min-height: 2.625rem;font-size: 16px;padding-top: 0.5em;}.card-body", shadowSelector, " {font-size: 16px;}.card-default-border", shadowSelector, " {border-color: var(--edd-default-color);}.card-understated-border", shadowSelector, " {border-color: var(--edd-understated-color);}.card-error-border", shadowSelector, " {border-color: var(--edd-danger-color);}.card-success-border", shadowSelector, " {border-color: var(--edd-success-color);}.card-primary-border", shadowSelector, " {border-color: #17A2B8;}.card-warning-border", shadowSelector, " {border-color: var(--edd-warning-color);}.card-understated2-border", shadowSelector, " {border-color: var(--edd-understated-color);}.padding-after-icon", shadowSelector, " {padding-right: 0.5rem;}.edd-btn", shadowSelector, " {border-radius: 15px;min-height: 60px;padding: 15px 22px;}.edd-btn", shadowSelector, ",.edd-btn-large", shadowSelector, " {width: 100%;font-size: 21px;}.btn:focus", shadowSelector, " {border: none;}.edd-btn-primary", shadowSelector, " {color: var(--edd-primary-font-color);background-color: var(--edd-primary-color);border: 1px solid var(--edd-primary-color);}.edd-btn-primary:hover", shadowSelector, " {color: #fff;background-color: #035376;border: 1px solid #035376;}.edd-btn-secondary", shadowSelector, " {color: var(--edd-secondary-button-color);background-color: whitesmoke;border: 1px solid var(--edd-secondary-button-color);}.edd-btn-secondary:hover", shadowSelector, " {color: #02374e;background-color: #fff;border: 1px solid#000;}button", shadowSelector, " .edd-icon", shadowSelector, " {color: #ffff;font-size: 30px !important;padding-right: 13px;}.valid", shadowSelector, ",.valid", shadowSelector, " i", shadowSelector, ",.valid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-success-color);}.invalid", shadowSelector, ",.invalid", shadowSelector, " i", shadowSelector, ",.invalid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-danger-color);}@media only screen and (min-width : 300px) {.left-div-form", shadowSelector, " {margin: 31px 0 50px;}.bottom-footer", shadowSelector, " {text-align: center;}}@media only screen and (max-width : 400px) {.edd-btn", shadowSelector, " label", shadowSelector, " {word-break: break-word;}}@media only screen and (min-width : 768px) {.left-div-form", shadowSelector, " {margin: 42px 0 50px;}.edd-btn", shadowSelector, " {min-width: 8.125rem;width: auto;}.edd-btn-large", shadowSelector, " {min-height: 44px;height: auto;min-width: 220px;width: auto;}.bottom-footer", shadowSelector, " {text-align: start;}.help-links", shadowSelector, " li", shadowSelector, " {padding-right: 30px;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-right: 1rem !important;margin-bottom: 0.5rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-left: 1rem !important;margin-bottom: 0.5rem !important;}}@media only screen and (min-width : 1200px) {.button-style", shadowSelector, " {width: 30%;}.left-div-form", shadowSelector, " {margin: 40px 0 50px;}.w-max-content", shadowSelector, " {width: max-content;}}@media only screen and (min-width : 1440px) {.button-style", shadowSelector, " {width: 30%;}.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 9.5em 0em !important;}.left-div-form", shadowSelector, " {margin: 40px 0 50px;}ul.navbar-nav", shadowSelector, " li", shadowSelector, " {padding: 0em 2em 0em 2em;}.nav-icon", shadowSelector, " {font-size: 32px;}}@media screen and (max-width : 1680px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 8.4em 0em !important;}}@media screen and (max-width : 1440px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 5.5em 0em !important;}}@media screen and (max-width : 1366px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 4.5em 0em !important;}}@media screen and (max-width : 1280px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 1em 0em !important;}}@media screen and (max-width : 768px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0px 28px 0px 28px !important;}.help-links", shadowSelector, " {text-align: center;}.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, "::after {content: '|';padding: 5px;color: #fff;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 35px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 25px;}}@media screen and (min-width : 769px) {.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 45px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .language-link-div.edd-mr-bottom", shadowSelector, " {margin-bottom: 26px;}}@media only screen and (width:768px) {.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, "::after {content: '';}}input", shadowSelector, "::-ms-reveal {display: none;}.message-header", shadowSelector, " {font-size: 28.8px;}.message-body", shadowSelector, " {line-height: 40px;letter-spacing: 0.3px;}.edd-input-error", shadowSelector, " {box-sizing: border-box;border: 2px solid var(--edd-danger-color) !important;}@media only screen and (width:768px) {", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 18px !important;}}", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 20px !important;--lwc-heightInput: 60px !important;--slds-c-input-radius-border: 15px !important;--slds-c-input-color-border: #888888 !important;--lwc-colorBorderError: var(--edd-danger-color) !important;}", useActualHostSelector ? ":host .selectQuestion-combo" : hostSelector + " .selectQuestion-combo", shadowSelector, " {--slds-c-input-shadow: unset !important;}.icon-bgcolor", shadowSelector, " {background-color: #daa520;}.iconspace", shadowSelector, " {padding-right: 5px;}.pt-30", shadowSelector, " {padding-top: 30px;}.ft-inherit", shadowSelector, " {font-size: inherit;line-height: inherit;letter-spacing: inherit;}h1", shadowSelector, " {font-size: 36px;line-height: 44px;letter-spacing: 0.3px;}.help-text", shadowSelector, ",.intro-text", shadowSelector, ",.help-text", shadowSelector, ">*", shadowSelector, ",.intro-text", shadowSelector, ">*", shadowSelector, " {font-size: 24px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ",.body-text", shadowSelector, ",.body-text", shadowSelector, ">*", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}button", shadowSelector, ",button", shadowSelector, " label", shadowSelector, " {font-size: 21px;line-height: 26px;letter-spacing: 0.7px;}.req-text", shadowSelector, ",.req-text", shadowSelector, " *", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}@media only screen and (max-width : 769px) {h1", shadowSelector, " {font-size: 32px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ", .help-text", shadowSelector, ", .intro-text", shadowSelector, ", .body-text", shadowSelector, ", .help-text", shadowSelector, ">*", shadowSelector, ", .intro-text", shadowSelector, ">*", shadowSelector, ", .body-text", shadowSelector, ">*", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.1px;}.edd-grp-btn-bottom", shadowSelector, " {margin-bottom: 1rem;}}.form-control-label", shadowSelector, " {line-height: 30px;}.text-danger", shadowSelector, " {color: #D24532 !important;line-height: 24px;}.skip-link", shadowSelector, " {position: absolute;top: -2px;z-index: 9999;font-size: 15px;margin-left: 10px;background: #fffbfb;border-bottom-right-radius: 5px;padding: 0 8px;left: 50% !important;transform: translate(-50%, -100%);clip: unset;border-bottom-left-radius: 5px;}.skip-link:focus", shadowSelector, " {transform: translate(-50%, 0%);}.skip-link:hover", shadowSelector, " {color: var(--edd-default-font-color);text-decoration: underline !important;}h1:focus-visible", shadowSelector, " {outline: unset;}.main-content", shadowSelector, ' {min-height: unset;}[type="checkbox"]:not(:checked)', shadowSelector, ',[type="checkbox"]:checked', shadowSelector, ' {position: absolute;left: -9999px;}[type="checkbox"]:not(:checked)', shadowSelector, "+label", shadowSelector, ',[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, ' {display: inline-block;margin-left: 0.5rem;}[type="checkbox"]:not(:checked)', shadowSelector, "+label", shadowSelector, ':before,[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, `:before {content: '';position: absolute;left: 0px;top: 7px;width: 25px;height: 25px;border: 2px solid #888888;background: #ffffff;border-radius: 2px;box-shadow: inset 0 1px 3px rgba(0, 0, 0, .1);}[type="checkbox"]:not(:checked)`, shadowSelector, "+label", shadowSelector, ':after,[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, `:after {content: '';position: absolute;top: 9px;left: 8px;font-size: 20px;line-height: 1.2;color: #0070D2;transition: all .2s;font-weight: bold;transform: rotate(45deg) !important;height: 15px;width: 9px;border-bottom: 4px solid #0070D2;border-right: 4px solid #0070D2;}[type="checkbox"]:not(:checked)`, shadowSelector, "+label", shadowSelector, ':after {opacity: 0;transform: scale(0);}[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, ':after {opacity: 1;transform: scale(1);}[type="checkbox"]:disabled:not(:checked)', shadowSelector, "+label", shadowSelector, ':before,[type="checkbox"]:disabled:checked', shadowSelector, "+label", shadowSelector, ':before {box-shadow: none;border-color: #888888;background-color: #dddddd;}[type="checkbox"]:disabled:checked', shadowSelector, "+label", shadowSelector, ':after {color: #999999;}[type="checkbox"]:disabled', shadowSelector, "+label", shadowSelector, " {color: #aaaaaa;}.noBottomMargin", shadowSelector, " {margin-bottom: 0 !important;}"].join("");
  }
  var accountLockedOut_default = [stylesheet22];

  // myedd-app/modules/c/accountLockedOut/accountLockedOut.html
  var $fragment125 = parseFragment`<a href="javascript:void(0)" class="skip-link${0}"${2}>Skip to Main Content</a>`;
  var $fragment217 = parseFragment`<div class="edd-mr-bottom${0}"${2}><h1 class="edd-mr-bottom comp-header${0}" data-id="skip-content"${2}>${"t2"}</h1></div>`;
  var $fragment313 = parseFragment`<div class="edd-mr-bottom${0}"${2}><button class="edd-btn edd-btn-primary${0}"${2}>${"t2"}</button></div>`;
  var stc022 = {
    key: 2
  };
  var stc120 = {
    classMap: {
      "container-fluid": true,
      "white-background": true,
      "main-content": true
    },
    key: 3
  };
  var stc214 = {
    classMap: {
      "row": true,
      "justify-content-md-center": true,
      "edd-body": true
    },
    key: 4
  };
  var stc314 = {
    classMap: {
      "col": true,
      "col-lg-6": true,
      "center-div": true
    },
    key: 5
  };
  var stc414 = {
    classMap: {
      "left-div-form": true
    },
    key: 6
  };
  var stc513 = {
    classMap: {
      "edd-form-information": true
    },
    key: 7
  };
  var stc69 = {
    classMap: {
      "edd-mr-bottom": true
    },
    key: 10
  };
  var stc78 = {
    classMap: {
      "help-text": true,
      "edd-mr-bottom": true
    },
    key: 11
  };
  var stc86 = {
    key: 15
  };
  function tmpl26($api, $cmp, $slotset, $ctx) {
    const { b: api_bind, sp: api_static_part, st: api_static_fragment, c: api_custom_element, d: api_dynamic_text, h: api_element } = $api;
    const { _m0, _m1, _m2 } = $ctx;
    return [api_static_fragment($fragment125, 1, [api_static_part(0, {
      on: _m1 || ($ctx._m1 = {
        "click": api_bind($cmp.handleSkipLink)
      })
    }, null)]), api_custom_element("c-global-header", globalHeader_default3, stc022), api_element("div", stc120, [api_element("div", stc214, [api_element("div", stc314, [api_element("div", stc414, [api_element("div", stc513, [api_static_fragment($fragment217, 9, [api_static_part(2, null, api_dynamic_text($cmp.label.Account_Locked))]), api_element("div", stc69, [api_element("p", stc78, [api_custom_element("lightning-formatted-rich-text", formattedRichText_default3, {
      props: {
        "value": $cmp.label.Account_Locked_Content
      },
      key: 12
    })])]), api_static_fragment($fragment313, 14, [api_static_part(1, {
      on: _m2 || ($ctx._m2 = {
        "click": api_bind($cmp.handleAccountLocked)
      })
    }, null), api_static_part(2, null, api_dynamic_text($cmp.label.Reset_Password_Title_Header))])])])])])]), api_custom_element("c-global-footer", globalFooter_default3, stc86)];
  }
  var accountLockedOut_default2 = registerTemplate(tmpl26);
  tmpl26.stylesheets = [];
  tmpl26.stylesheetToken = "lwc-1lvoqk4eg6f";
  if (accountLockedOut_default) {
    tmpl26.stylesheets.push.apply(tmpl26.stylesheets, accountLockedOut_default);
  }
  if (empty_scoped_default) {
    tmpl26.stylesheets.push.apply(tmpl26.stylesheets, empty_scoped_default);
  }
  freezeTemplate(tmpl26);

  // myedd-app/modules/c/accountLockedOut/accountLockedOut.js
  var AccountLockedOut = class extends LightningElement {
    constructor(...args) {
      super(...args);
      this.languageChosen = void 0;
      this.label = {
        Account_Locked_Content: labels_default.Account_Locked_Content,
        Account_Locked: labels_default.Account_Locked,
        Reset_Password_Title_Header: labels_default.Reset_Password_Title_Header
      };
    }
    renderedCallback() {
      const header = this.template.querySelector(".comp-header");
      if (header != null) document.title = header.innerHTML;
    }
    // The page records the lockout against the account named in the address.
    async connectedCallback() {
      const params = new URL(location.href).searchParams;
      const language = params.get("language");
      this.languageChosen = language != null && language.length > 0 ? language : "en_US";
      const hash = `${encodeURIComponent(params.get("userEmail"))}`;
      if (hash == null || hash.length === 0) return;
      const known = window.sessionStorage.getItem(hash);
      if (known != null && known.length > 0) this.handleCreateUserLockedOutTransaction(known);
      else {
        try {
          const email = await decodeUserEmail({
            encodedEmail: hash,
            compName: "accountLockedOut.js"
          });
          window.sessionStorage.setItem(hash, email);
          await createUserLockedOutTransaction({
            email
          });
        } catch (e) {
          return;
        }
      }
    }
    handleCreateUserLockedOutTransaction(email) {
      createUserLockedOutTransaction({
        email
      }).then(() => {
      }).catch(() => {
      });
    }
    handleAccountLocked() {
      openSitePage("/s/scpforgotpassword?language=" + this.languageChosen);
    }
    handleSkipLink() {
      const header = this.template.querySelector('h1[data-id="skip-content"]');
      if (header === null) return;
      this.template.querySelector(".main-content").scrollIntoView({
        behavior: "smooth"
      });
      header.focus();
    }
    /*LWC compiler v9.7.1*/
  };
  registerDecorators(AccountLockedOut, {
    fields: ["languageChosen", "label"]
  });
  var __lwc_component_class_internal26 = registerComponent(AccountLockedOut, {
    tmpl: accountLockedOut_default2,
    sel: "c-account-locked-out",
    apiVersion: 66
  });
  var accountLockedOut_default3 = __lwc_component_class_internal26;

  // myedd-app/modules/c/scpSessionTimeout/scpSessionTimeout.css
  function stylesheet23(token, useActualHostSelector, useNativeDirPseudoclass) {
    var shadowSelector = token ? "[" + token + "]" : "";
    var hostSelector = token ? "[" + token + "-host]" : "";
    var suffixToken = token ? "-" + token : "";
    return [useActualHostSelector ? ":host {" : hostSelector + " {", "--edd-primary-color: #046B99;--edd-default-font-color: #333333;--edd-primary-font-color: #FFFFFF;--edd-default-font-size: 20px;--edd-default-font-family: 'Public Sans', sans-serif;--edd-danger-color: #D24532;--edd-input-focus-color: #9746FF;--edd-secondary-button-color: #555555;--edd-understated-color: #E1F2F7;--edd-success-color: #16872E;--edd-warning-color: #FDB81E;--edd-btn-default-border-color: #555555;--edd-hover-color: #B55E00;--edd-secondary-font-family: 'Bree Serif', sans-serif;--edd-default-letter-spacing: 0.3px;--edd-default-line-height: 30px;--edd-default-line-height-mobile: 30px;}*", shadowSelector, " {font-family: var(--edd-default-font-family);font-size: var(--edd-default-font-size);color: var(--edd-default-font-color);line-height: var(--edd-default-line-height);letter-spacing: var(--edd-default-letter-spacing);}.container-fluid", shadowSelector, " {background-color: #ffffff;}.edd-form-information", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .edd-mr-bottom-header", shadowSelector, " {margin-bottom: 30px;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 45px;}.edd-mr-top-bottom", shadowSelector, " {margin-top: 30px !important;margin-bottom: 30px !important;}h1", shadowSelector, ",h2", shadowSelector, ",h3", shadowSelector, ",h4", shadowSelector, ",h5", shadowSelector, ",h6", shadowSelector, ",button", shadowSelector, ",button", shadowSelector, " label", shadowSelector, " {font-family: var(--edd-secondary-font-family);}button", shadowSelector, " label", shadowSelector, " {color: var(--edd-primary-font-color);font-weight: normal;}a", shadowSelector, " {color: var(--edd-primary-color);background-image: -webkit-linear-gradient(right, var(--edd-primary-color) 50%, transparent 50%);background-image: -moz-linear-gradient(right, var(--edd-primary-color) 50%, transparent 50%);background-image: linear-gradient(to right, var(--edd-primary-color) 50%, transparent 50%);background-repeat: repeat-x;background-size: 2px 1px;background-position: center bottom 4%;background-origin: padding-box;text-decoration: none !important;}.form-select", shadowSelector, " {background-image: url('/sfsites/c/resource/ca_icons/caret-down-solid.svg') !important;}.white-background", shadowSelector, " {background-color: #fff;}.white-text", shadowSelector, " {color: #fff;}.edd-required", shadowSelector, " {color: var(--edd-danger-color);font-weight: bold;font-size: 20px;line-height: unset;}.form-group", shadowSelector, " {margin-bottom: unset;}.left-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0 0 28px;}.center-div", shadowSelector, " .edd-form", shadowSelector, " .edd-mr-bottom", shadowSelector, " {padding: 0 0 20px;}.edd-form", shadowSelector, " .edd-link-bottom", shadowSelector, " {padding: 0 0 35px;}.edd-body", shadowSelector, " {min-height: 600px;}.required-label", shadowSelector, " {color: var(--edd-danger-color) !important;font-weight: bold;}.slds-form-element__help", shadowSelector, ",.slds-form-element__helper", shadowSelector, " {--bs-text-opacity: 1;color: rgba(var(--bs-danger-rgb), var(--bs-text-opacity)) !important;font-family: var(--edd-default-font-family) !important;font-size: var(--edd-default-font-size) !important;}input:not([type='checkbox'], [type='radio'])", shadowSelector, ",select", shadowSelector, " {height: 60px;border-radius: 15px;border-color: #888888;border: 1px solid #888888;margin-bottom: 8px;margin-top: 8px;}.form-control:focus", shadowSelector, ",.form-select:focus", shadowSelector, " {box-shadow: unset !important;}input:focus", shadowSelector, ",.edd-input:focus", shadowSelector, " {border: 2px solid #9746FF;outline: unset !important;}.edd-btn:focus", shadowSelector, " {}.edd-password-toggle", shadowSelector, " {float: right;font-size: 20px;cursor: pointer;display: flex;align-items: center;justify-content: unset;position: relative;width: 79px;color: #006892;line-height: 18px;}.ca-gov-icon-eye", shadowSelector, ':before {content: "\\e91f";color: #006892;font-size: 30px;line-height: 45px;}.ca-gov-icon-eye-slash', shadowSelector, " {color: #006892;font-size: 30px;}.card-default", shadowSelector, " {background-color: var(--edd-default-color);}.card-understated", shadowSelector, " {background-color: var(--edd-understated-color);}.card-error", shadowSelector, " {background-color: var(--edd-danger-color);color: white !important;}.card-success", shadowSelector, " {background-color: var(--edd-success-color);color: white !important;}.card-primary", shadowSelector, " {background-color: var(--edd-primary-color);color: white !important;}.card-warning", shadowSelector, " {background-color: var(--edd-warning-color);color: #333333 !important;}.card-understated2", shadowSelector, " {background-color: var(--edd-understated-color);}.card-style", shadowSelector, " {min-height: 2.625rem;font-size: 16px;padding-top: 0.5em;}.card-body", shadowSelector, " {font-size: 16px;}.card-default-border", shadowSelector, " {border-color: var(--edd-default-color);}.card-understated-border", shadowSelector, " {border-color: var(--edd-understated-color);}.card-error-border", shadowSelector, " {border-color: var(--edd-danger-color);}.card-success-border", shadowSelector, " {border-color: var(--edd-success-color);}.card-primary-border", shadowSelector, " {border-color: #17A2B8;}.card-warning-border", shadowSelector, " {border-color: var(--edd-warning-color);}.card-understated2-border", shadowSelector, " {border-color: var(--edd-understated-color);}.padding-after-icon", shadowSelector, " {padding-right: 0.5rem;}.edd-btn", shadowSelector, " {border-radius: 15px;min-height: 60px;padding: 15px 22px;}.edd-btn", shadowSelector, ",.edd-btn-large", shadowSelector, " {width: 100%;font-size: 21px;}.btn:focus", shadowSelector, " {border: none;}.edd-btn-primary", shadowSelector, " {color: var(--edd-primary-font-color);background-color: var(--edd-primary-color);border: 1px solid var(--edd-primary-color);}.edd-btn-primary:hover", shadowSelector, " {color: #fff;background-color: #035376;border: 1px solid #035376;}.edd-btn-secondary", shadowSelector, " {color: var(--edd-secondary-button-color);background-color: whitesmoke;border: 1px solid var(--edd-secondary-button-color);}.edd-btn-secondary:hover", shadowSelector, " {color: #02374e;background-color: #fff;border: 1px solid#000;}button", shadowSelector, " .edd-icon", shadowSelector, " {color: #ffff;font-size: 30px !important;padding-right: 13px;}.valid", shadowSelector, ",.valid", shadowSelector, " i", shadowSelector, ",.valid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-success-color);}.invalid", shadowSelector, ",.invalid", shadowSelector, " i", shadowSelector, ",.invalid", shadowSelector, " .slds-rich-text-editor__output", shadowSelector, " {color: var(--edd-danger-color);}@media only screen and (min-width : 300px) {.left-div-form", shadowSelector, " {margin: 31px 0 50px;}.bottom-footer", shadowSelector, " {text-align: center;}}@media only screen and (max-width : 400px) {.edd-btn", shadowSelector, " label", shadowSelector, " {word-break: break-word;}}@media only screen and (min-width : 768px) {.left-div-form", shadowSelector, " {margin: 42px 0 50px;}.edd-btn", shadowSelector, " {min-width: 8.125rem;width: auto;}.edd-btn-large", shadowSelector, " {min-height: 44px;height: auto;min-width: 220px;width: auto;}.bottom-footer", shadowSelector, " {text-align: start;}.help-links", shadowSelector, " li", shadowSelector, " {padding-right: 30px;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-right: 1rem !important;margin-bottom: 0.5rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {margin-left: 1rem !important;margin-bottom: 0.5rem !important;}}@media only screen and (min-width : 1200px) {.button-style", shadowSelector, " {width: 30%;}.left-div-form", shadowSelector, " {margin: 40px 0 50px;}.w-max-content", shadowSelector, " {width: max-content;}}@media only screen and (min-width : 1440px) {.button-style", shadowSelector, " {width: 30%;}.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 9.5em 0em !important;}.left-div-form", shadowSelector, " {margin: 40px 0 50px;}ul.navbar-nav", shadowSelector, " li", shadowSelector, " {padding: 0em 2em 0em 2em;}.nav-icon", shadowSelector, " {font-size: 32px;}}@media screen and (max-width : 1680px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 8.4em 0em !important;}}@media screen and (max-width : 1440px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 5.5em 0em !important;}}@media screen and (max-width : 1366px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 4.5em 0em !important;}}@media screen and (max-width : 1280px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0em 1em 0em !important;}}@media screen and (max-width : 768px) {.left-div", shadowSelector, ", .center-div", shadowSelector, " {padding: 0px 28px 0px 28px !important;}.help-links", shadowSelector, " {text-align: center;}.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, "::after {content: '|';padding: 5px;color: #fff;}.btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.modal-btn-row", shadowSelector, " .edd-btn", shadowSelector, " {min-width: 100%;margin-bottom: 1rem !important;}.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 35px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 25px;}}@media screen and (min-width : 769px) {.profile-screen", shadowSelector, " .title-margin", shadowSelector, " {margin-bottom: 45px !important;}.profile-screen", shadowSelector, " .edd-mr-bottom", shadowSelector, " {margin-bottom: 35px;}.edd-form-information", shadowSelector, " .language-link-div.edd-mr-bottom", shadowSelector, " {margin-bottom: 26px;}}@media only screen and (width:768px) {.help-links", shadowSelector, " li:not(:last-child)", shadowSelector, "::after {content: '';}}input", shadowSelector, "::-ms-reveal {display: none;}.message-header", shadowSelector, " {font-size: 28.8px;}.message-body", shadowSelector, " {line-height: 40px;letter-spacing: 0.3px;}.edd-input-error", shadowSelector, " {box-sizing: border-box;border: 2px solid var(--edd-danger-color) !important;}@media only screen and (width:768px) {", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 18px !important;}}", useActualHostSelector ? ":host .custominputfield" : hostSelector + " .custominputfield", shadowSelector, " {--lwc-fontSize2: 20px !important;--lwc-heightInput: 60px !important;--slds-c-input-radius-border: 15px !important;--slds-c-input-color-border: #888888 !important;--lwc-colorBorderError: var(--edd-danger-color) !important;}", useActualHostSelector ? ":host .selectQuestion-combo" : hostSelector + " .selectQuestion-combo", shadowSelector, " {--slds-c-input-shadow: unset !important;}.icon-bgcolor", shadowSelector, " {background-color: #daa520;}.iconspace", shadowSelector, " {padding-right: 5px;}.pt-30", shadowSelector, " {padding-top: 30px;}.ft-inherit", shadowSelector, " {font-size: inherit;line-height: inherit;letter-spacing: inherit;}h1", shadowSelector, " {font-size: 36px;line-height: 44px;letter-spacing: 0.3px;}.help-text", shadowSelector, ",.intro-text", shadowSelector, ",.help-text", shadowSelector, ">*", shadowSelector, ",.intro-text", shadowSelector, ">*", shadowSelector, " {font-size: 24px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ",.body-text", shadowSelector, ",.body-text", shadowSelector, ">*", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}button", shadowSelector, ",button", shadowSelector, " label", shadowSelector, " {font-size: 21px;line-height: 26px;letter-spacing: 0.7px;}.req-text", shadowSelector, ",.req-text", shadowSelector, " *", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.3px;}@media only screen and (max-width : 769px) {h1", shadowSelector, " {font-size: 32px;line-height: 40px;letter-spacing: 0.3px;}.language-link", shadowSelector, ", .help-text", shadowSelector, ", .intro-text", shadowSelector, ", .body-text", shadowSelector, ", .help-text", shadowSelector, ">*", shadowSelector, ", .intro-text", shadowSelector, ">*", shadowSelector, ", .body-text", shadowSelector, ">*", shadowSelector, " {font-size: 20px;line-height: 30px;letter-spacing: 0.1px;}.edd-grp-btn-bottom", shadowSelector, " {margin-bottom: 1rem;}}.form-control-label", shadowSelector, " {line-height: 30px;}.text-danger", shadowSelector, " {color: #D24532 !important;line-height: 24px;}.skip-link", shadowSelector, " {position: absolute;top: -2px;z-index: 9999;font-size: 15px;margin-left: 10px;background: #fffbfb;border-bottom-right-radius: 5px;padding: 0 8px;left: 50% !important;transform: translate(-50%, -100%);clip: unset;border-bottom-left-radius: 5px;}.skip-link:focus", shadowSelector, " {transform: translate(-50%, 0%);}.skip-link:hover", shadowSelector, " {color: var(--edd-default-font-color);text-decoration: underline !important;}h1:focus-visible", shadowSelector, " {outline: unset;}.main-content", shadowSelector, ' {min-height: unset;}[type="checkbox"]:not(:checked)', shadowSelector, ',[type="checkbox"]:checked', shadowSelector, ' {position: absolute;left: -9999px;}[type="checkbox"]:not(:checked)', shadowSelector, "+label", shadowSelector, ',[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, ' {display: inline-block;margin-left: 0.5rem;}[type="checkbox"]:not(:checked)', shadowSelector, "+label", shadowSelector, ':before,[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, `:before {content: '';position: absolute;left: 0px;top: 7px;width: 25px;height: 25px;border: 2px solid #888888;background: #ffffff;border-radius: 2px;box-shadow: inset 0 1px 3px rgba(0, 0, 0, .1);}[type="checkbox"]:not(:checked)`, shadowSelector, "+label", shadowSelector, ':after,[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, `:after {content: '';position: absolute;top: 9px;left: 8px;font-size: 20px;line-height: 1.2;color: #0070D2;transition: all .2s;font-weight: bold;transform: rotate(45deg) !important;height: 15px;width: 9px;border-bottom: 4px solid #0070D2;border-right: 4px solid #0070D2;}[type="checkbox"]:not(:checked)`, shadowSelector, "+label", shadowSelector, ':after {opacity: 0;transform: scale(0);}[type="checkbox"]:checked', shadowSelector, "+label", shadowSelector, ':after {opacity: 1;transform: scale(1);}[type="checkbox"]:disabled:not(:checked)', shadowSelector, "+label", shadowSelector, ':before,[type="checkbox"]:disabled:checked', shadowSelector, "+label", shadowSelector, ':before {box-shadow: none;border-color: #888888;background-color: #dddddd;}[type="checkbox"]:disabled:checked', shadowSelector, "+label", shadowSelector, ':after {color: #999999;}[type="checkbox"]:disabled', shadowSelector, "+label", shadowSelector, " {color: #aaaaaa;}.noBottomMargin", shadowSelector, " {margin-bottom: 0 !important;}"].join("");
  }
  var scpSessionTimeout_default = [stylesheet23];

  // myedd-app/modules/c/scpSessionTimeout/scpSessionTimeout.html
  var $fragment126 = parseFragment`<a href="javascript:void(0)" class="skip-link${0}"${2}>Skip to Main Content</a>`;
  var $fragment218 = parseFragment`<div class="edd-mr-bottom${0}"${2}><h1 class="edd-mr-bottom comp-header${0}" data-id="skip-content"${2}>${"t2"}</h1></div>`;
  var $fragment314 = parseFragment`<div class="edd-mr-bottom${0}"${2}><button class="edd-btn edd-btn-primary${0}"${2}>${"t2"}</button></div>`;
  var stc023 = {
    key: 2
  };
  var stc121 = {
    classMap: {
      "container-fluid": true,
      "white-background": true,
      "main-content": true
    },
    key: 3
  };
  var stc215 = {
    classMap: {
      "row": true,
      "justify-content-md-center": true,
      "edd-body": true
    },
    key: 4
  };
  var stc315 = {
    classMap: {
      "col": true,
      "col-lg-6": true,
      "center-div": true
    },
    key: 5
  };
  var stc415 = {
    classMap: {
      "left-div-form": true
    },
    key: 6
  };
  var stc514 = {
    classMap: {
      "edd-form-information": true
    },
    key: 7
  };
  var stc610 = {
    classMap: {
      "edd-mr-bottom": true
    },
    key: 10
  };
  var stc79 = {
    classMap: {
      "help-text": true,
      "edd-mr-bottom": true
    },
    key: 11
  };
  var stc87 = {
    key: 15
  };
  function tmpl27($api, $cmp, $slotset, $ctx) {
    const { b: api_bind, sp: api_static_part, st: api_static_fragment, c: api_custom_element, d: api_dynamic_text, h: api_element } = $api;
    const { _m0, _m1, _m2 } = $ctx;
    return [api_static_fragment($fragment126, 1, [api_static_part(0, {
      on: _m1 || ($ctx._m1 = {
        "click": api_bind($cmp.handleSkipLink)
      })
    }, null)]), api_custom_element("c-global-header", globalHeader_default3, stc023), api_element("div", stc121, [api_element("div", stc215, [api_element("div", stc315, [api_element("div", stc415, [api_element("div", stc514, [api_static_fragment($fragment218, 9, [api_static_part(2, null, api_dynamic_text($cmp.label.Session_Timeout))]), api_element("div", stc610, [api_element("p", stc79, [api_custom_element("lightning-formatted-rich-text", formattedRichText_default3, {
      props: {
        "value": $cmp.label.Session_Timeout_Content
      },
      key: 12
    })])]), api_static_fragment($fragment314, 14, [api_static_part(1, {
      on: _m2 || ($ctx._m2 = {
        "click": api_bind($cmp.handleSessionTimeout)
      })
    }, null), api_static_part(2, null, api_dynamic_text($cmp.label.Back_To_Login))])])])])])]), api_custom_element("c-global-footer", globalFooter_default3, stc87)];
  }
  var scpSessionTimeout_default2 = registerTemplate(tmpl27);
  tmpl27.stylesheets = [];
  tmpl27.stylesheetToken = "lwc-46oppmcdtja";
  if (scpSessionTimeout_default) {
    tmpl27.stylesheets.push.apply(tmpl27.stylesheets, scpSessionTimeout_default);
  }
  if (empty_scoped_default) {
    tmpl27.stylesheets.push.apply(tmpl27.stylesheets, empty_scoped_default);
  }
  freezeTemplate(tmpl27);

  // myedd-app/modules/c/scpSessionTimeout/scpSessionTimeout.js
  var ScpSessionTimeout = class extends LightningElement {
    constructor(...args) {
      super(...args);
      this.languageChosen = void 0;
      this.label = {
        Session_Timeout: labels_default.Session_Timeout,
        Session_Timeout_Content: labels_default.Session_Timeout_Content,
        Back_To_Login: labels_default.Back_To_Login
      };
    }
    connectedCallback() {
      const language = new URL(location.href).searchParams.get("language");
      this.languageChosen = language != null && language.length > 0 ? language : "en_US";
    }
    renderedCallback() {
      const header = this.template.querySelector(".comp-header");
      if (header != null) document.title = header.innerHTML;
    }
    handleSessionTimeout() {
      openSitePage("/s/scplogin?language=" + this.languageChosen);
    }
    handleSkipLink() {
      const header = this.template.querySelector('h1[data-id="skip-content"]');
      if (header === null) return;
      this.template.querySelector(".main-content").scrollIntoView({
        behavior: "smooth"
      });
      header.focus();
    }
    /*LWC compiler v9.7.1*/
  };
  registerDecorators(ScpSessionTimeout, {
    fields: ["languageChosen", "label"]
  });
  var __lwc_component_class_internal27 = registerComponent(ScpSessionTimeout, {
    tmpl: scpSessionTimeout_default2,
    sel: "c-scp-session-timeout",
    apiVersion: 66
  });
  var scpSessionTimeout_default3 = __lwc_component_class_internal27;

  // myedd-app/entry.js
  var ROOTS = {
    "c-scp-login": scpLogin_default3,
    "c-registration": registration_default3,
    "c-mfa-challenge": mfaChallenge_default3,
    "c-unknown-error": unknownError_default3,
    "c-account-locked-out": accountLockedOut_default3,
    "c-scp-session-timeout": scpSessionTimeout_default3
  };
  function boot() {
    const cfg = window.__MYEDD || {};
    const tag = cfg.root || "c-scp-login";
    const Ctor = ROOTS[tag];
    if (!Ctor) throw new Error("unknown myedd root " + tag);
    const el = createElement(tag, { is: Ctor });
    el.setAttribute("data-data-rendering-service-uid", "40");
    el.setAttribute("data-aura-rendered-by", "360:0");
    const mount2 = document.querySelector('#CustomerPortalTemplate [data-region-name="1"] > .ui-widget') || document.body;
    mount2.appendChild(el);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
