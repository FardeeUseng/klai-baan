"use client";

import { useEffect } from "react";

let activeLockCount = 0;
let savedScrollY = 0;
let savedHtmlOverflow = "";
let savedHtmlOverscroll = "";
let savedBodyOverflow = "";
let savedBodyPosition = "";
let savedBodyTop = "";
let savedBodyLeft = "";
let savedBodyRight = "";
let savedBodyWidth = "";
let savedBodyPaddingRight = "";
let savedBodyOverscroll = "";

function acquireBodyScrollLock() {
  if (typeof window === "undefined") {
    return;
  }

  activeLockCount += 1;
  if (activeLockCount > 1) {
    return;
  }

  const html = document.documentElement;
  const body = document.body;

  savedScrollY = window.scrollY;
  savedHtmlOverflow = html.style.overflow;
  savedHtmlOverscroll = html.style.overscrollBehavior;
  savedBodyOverflow = body.style.overflow;
  savedBodyPosition = body.style.position;
  savedBodyTop = body.style.top;
  savedBodyLeft = body.style.left;
  savedBodyRight = body.style.right;
  savedBodyWidth = body.style.width;
  savedBodyPaddingRight = body.style.paddingRight;
  savedBodyOverscroll = body.style.overscrollBehavior;

  const scrollbarWidth = window.innerWidth - html.clientWidth;

  html.style.overflow = "hidden";
  html.style.overscrollBehavior = "none";

  body.style.overflow = "hidden";
  body.style.position = "fixed";
  body.style.top = `-${savedScrollY}px`;
  body.style.left = "0";
  body.style.right = "0";
  body.style.width = "100%";
  body.style.overscrollBehavior = "none";

  if (scrollbarWidth > 0) {
    body.style.paddingRight = `${scrollbarWidth}px`;
  }
}

function releaseBodyScrollLock() {
  if (typeof window === "undefined") {
    return;
  }
  if (activeLockCount <= 0) {
    return;
  }

  activeLockCount -= 1;
  if (activeLockCount > 0) {
    return;
  }

  const html = document.documentElement;
  const body = document.body;

  html.style.overflow = savedHtmlOverflow;
  html.style.overscrollBehavior = savedHtmlOverscroll;

  body.style.overflow = savedBodyOverflow;
  body.style.position = savedBodyPosition;
  body.style.top = savedBodyTop;
  body.style.left = savedBodyLeft;
  body.style.right = savedBodyRight;
  body.style.width = savedBodyWidth;
  body.style.paddingRight = savedBodyPaddingRight;
  body.style.overscrollBehavior = savedBodyOverscroll;

  window.scrollTo(0, savedScrollY);
}

export function useBodyScrollLock(isLocked: boolean) {
  useEffect(() => {
    if (!isLocked) {
      return;
    }
    acquireBodyScrollLock();
    return () => {
      releaseBodyScrollLock();
    };
  }, [isLocked]);
}
