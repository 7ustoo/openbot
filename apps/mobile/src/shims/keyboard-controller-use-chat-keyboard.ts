/*!
 * @license
 * MIT License
 *
 * Copyright (c) 2021 Kiryl Ziusko
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */

import useScrollState from "openbot-keyboard-controller-source/components/hooks/useScrollState";
import {
  clampedScrollTarget,
  getEffectiveHeight,
  getMinimumPaddingAbsorbed,
  getScrollEffective,
  getVisibleMinimumPaddingFraction,
  isScrollAtEnd,
  shouldShiftContent,
} from "openbot-keyboard-controller-source/components/KeyboardChatScrollView/useChatKeyboard/helpers";
import type {
  UseChatKeyboardOptions,
  UseChatKeyboardReturn,
} from "openbot-keyboard-controller-source/components/KeyboardChatScrollView/useChatKeyboard/types";
import { safeScrollTo } from "openbot-keyboard-controller-source/components/utils/safeScrollTo";
import { useKeyboardHandler } from "openbot-keyboard-controller-source/hooks";
import { useCallback } from "react";
import type Reanimated from "react-native-reanimated";
import type { AnimatedRef } from "react-native-reanimated";
import { useSharedValue } from "react-native-reanimated";

export function useChatKeyboard(
  scrollViewRef: AnimatedRef<Reanimated.ScrollView>,
  options: UseChatKeyboardOptions,
): UseChatKeyboardReturn {
  "use no memo";

  const { inverted, keyboardLiftBehavior, freeze, offset, blankSpace, extraContentPadding } = options;

  const padding = useSharedValue(0);
  const currentHeight = useSharedValue(0);
  const offsetBeforeScroll = useSharedValue(0);
  const targetKeyboardHeight = useSharedValue(0);
  const closing = useSharedValue(false);
  const minimumPaddingFractionOnOpen = useSharedValue(0);
  const actualOpenShift = useSharedValue(0);
  const lastWritten = useSharedValue<number | null>(null);
  const previousWritten = useSharedValue<number | null>(null);
  const { layout, size, offset: scroll, onLayout, onContentSizeChange } = useScrollState(scrollViewRef);
  const scrollTo = useCallback(
    (y: number) => {
      "worklet";

      previousWritten.value = lastWritten.value;
      lastWritten.value = y;
      safeScrollTo(scrollViewRef, 0, y, false);
    },
    [scrollViewRef, lastWritten, previousWritten],
  );
  const followOutsideMoves = useCallback(() => {
    "worklet";

    const last = lastWritten.value;
    if (inverted || last === null) return;

    const current = scroll.value;
    const previous = previousWritten.value;
    if (Math.abs(current - last) <= 1 || (previous !== null && Math.abs(current - previous) <= 1)) return;

    if (offsetBeforeScroll.value !== -1) offsetBeforeScroll.value += current - last;
    lastWritten.value = current;
    previousWritten.value = null;
  }, [inverted, scroll, offsetBeforeScroll, lastWritten, previousWritten]);
  const clampScrollIfNeeded = useCallback(
    (effective: number, totalPaddingForMaxScroll?: number) => {
      "worklet";

      const paddingForMax = totalPaddingForMaxScroll !== undefined ? totalPaddingForMaxScroll : effective;
      const maxScroll = Math.max(size.value.height - layout.value.height + paddingForMax, 0);

      if (scroll.value > maxScroll) scrollTo(maxScroll);
    },
    [scrollTo, scroll, layout, size],
  );

  useKeyboardHandler(
    {
      onStart: (e) => {
        "worklet";

        if (freeze.value) {
          return;
        }

        lastWritten.value = scroll.value;
        previousWritten.value = null;

        if (e.height > 0) {
          targetKeyboardHeight.value = e.height;
          closing.value = false;
        } else {
          closing.value = true;
        }

        const effective = getEffectiveHeight(e.height, targetKeyboardHeight.value, offset);

        const atEnd = isScrollAtEnd(scroll.value, layout.value.height, size.value.height, inverted);

        const visibleFraction = getVisibleMinimumPaddingFraction(
          scroll.value,
          layout.value.height,
          size.value.height,
          blankSpace.value,
          inverted,
        );
        const minimumPaddingAbsorbed =
          visibleFraction >= 1 ? getMinimumPaddingAbsorbed(blankSpace.value, extraContentPadding.value) : 0;
        const scrollEffective = getScrollEffective(effective, minimumPaddingAbsorbed);

        if (inverted && e.duration === -1) {
          return;
        } else if (e.height > 0) {
          minimumPaddingFractionOnOpen.value = visibleFraction >= 1 ? 1 : 0;
          padding.value = effective;
          offsetBeforeScroll.value = scroll.value;

          if (!inverted && keyboardLiftBehavior === "whenAtEnd" && !atEnd) {
            offsetBeforeScroll.value = -1;
          } else if (!inverted && scrollEffective === 0) {
            offsetBeforeScroll.value = -1;
          } else if (inverted && scrollEffective === 0) {
            offsetBeforeScroll.value = scroll.value;
          }
        } else {
          if (inverted) {
            offsetBeforeScroll.value = scroll.value;
          } else {
            if (offsetBeforeScroll.value !== -1) {
              offsetBeforeScroll.value = scroll.value - actualOpenShift.value;
            }
          }
        }
      },
      onMove: (e) => {
        "worklet";

        if (freeze.value) {
          return;
        }

        currentHeight.value = e.height;
        followOutsideMoves();

        if (inverted) {
          if (e.duration === -1) {
            return;
          }

          const effective = getEffectiveHeight(e.height, targetKeyboardHeight.value, offset);

          const minimumPaddingAbsorbed =
            getMinimumPaddingAbsorbed(blankSpace.value, extraContentPadding.value) * minimumPaddingFractionOnOpen.value;
          const scrollEffective = getScrollEffective(effective, minimumPaddingAbsorbed);
          const actualTotalPadding = Math.max(blankSpace.value, effective + extraContentPadding.value);

          const wasAtEnd = isScrollAtEnd(offsetBeforeScroll.value, layout.value.height, size.value.height, inverted);

          if (keyboardLiftBehavior === "never" && wasAtEnd && effective < padding.value) {
            padding.value = effective;

            if (scrollEffective === 0 && minimumPaddingAbsorbed > 0) {
              return;
            }

            scrollTo(0);

            return;
          }

          if (!shouldShiftContent(keyboardLiftBehavior, wasAtEnd)) {
            if (closing.value && effective < padding.value) {
              padding.value = effective;
              clampScrollIfNeeded(effective, actualTotalPadding);
            }

            return;
          }

          if (scrollEffective === 0 && minimumPaddingAbsorbed > 0) {
            return;
          }

          if (keyboardLiftBehavior === "persistent") {
            const currentShift = offsetBeforeScroll.value + padding.value - scroll.value;

            if (effective < currentShift) {
              if (wasAtEnd) {
                padding.value = effective;
                scrollTo(0);
              } else if (closing.value) {
                padding.value = effective;
                clampScrollIfNeeded(effective, actualTotalPadding);
              }

              return;
            }
          }

          const target = offsetBeforeScroll.value + padding.value - scrollEffective;

          scrollTo(target);
        } else {
          const effective = getEffectiveHeight(e.height, targetKeyboardHeight.value, offset);

          const minimumPaddingAbsorbed =
            getMinimumPaddingAbsorbed(blankSpace.value, extraContentPadding.value) * minimumPaddingFractionOnOpen.value;
          const scrollEffective = getScrollEffective(effective, minimumPaddingAbsorbed);
          const actualTotalPadding = Math.max(blankSpace.value, effective + extraContentPadding.value);

          if (keyboardLiftBehavior === "never" && closing.value && effective < padding.value) {
            clampScrollIfNeeded(effective, actualTotalPadding);

            return;
          }

          if (!shouldShiftContent(keyboardLiftBehavior, true)) {
            return;
          }

          if (offsetBeforeScroll.value === -1) {
            if (closing.value) {
              clampScrollIfNeeded(effective, actualTotalPadding);
            }

            return;
          }

          if (keyboardLiftBehavior === "persistent" && closing.value) {
            const keepAt = offsetBeforeScroll.value + padding.value;
            const maxScroll = Math.max(size.value.height - layout.value.height + actualTotalPadding, 0);

            scrollTo(Math.min(keepAt, maxScroll));

            return;
          }

          const target = clampedScrollTarget(
            offsetBeforeScroll.value,
            scrollEffective,
            size.value.height,
            layout.value.height,
            actualTotalPadding,
          );

          scrollTo(target);

          if (!closing.value) {
            actualOpenShift.value = target - offsetBeforeScroll.value;
          }
        }
      },
      onEnd: (e) => {
        "worklet";

        if (freeze.value) {
          return;
        }

        followOutsideMoves();

        const effective = getEffectiveHeight(e.height, targetKeyboardHeight.value, offset);

        padding.value = effective;

        if (effective > 0 && offsetBeforeScroll.value !== -1) {
          actualOpenShift.value = scroll.value - offsetBeforeScroll.value;
        }
      },
    },
    [inverted, keyboardLiftBehavior, offset],
  );

  return {
    padding,
    currentHeight,
    contentOffsetY: undefined,
    scroll,
    layout,
    size,
    onLayout,
    onContentSizeChange,
  };
}
