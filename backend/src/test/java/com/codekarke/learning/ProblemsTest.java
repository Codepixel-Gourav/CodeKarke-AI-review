package com.codekarke.learning;

import java.util.*;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class ProblemsTest {
    @Test void catalogAndBoundaries() {
        assertEquals(106,Problems.catalog.size());
        Set<String> ids = new HashSet<>();
        for(var item:Problems.catalog) {
            assertTrue(ids.add(item.id()));
            assertEquals(0,Problems.answer(item.id(),List.of()),item.id());
            assertFalse(item.prompt().isBlank());
            Problems.answer(item.id(),List.of(-10,0,10));
            Problems.answer(item.id(),Collections.nCopies(40,10));
        }
    }
    @Test void knownResults() {
        assertEquals(6,Problems.answer("water",List.of(0,1,0,2,1,0,1,3,2,1,2,1)));
        assertEquals(-3,Problems.answer("mode",List.of(1,-3,-3,1)));
        assertEquals(4,Problems.answer("segments-zero",List.of(1,-1,1,-1)));
        assertEquals(4,Problems.answer("long-zero",List.of(1,-1,1,-1)));
        assertEquals(3,Problems.answer("pair-inversion",List.of(3,2,1)));
        assertEquals(2,Problems.answer("adj-inversion",List.of(3,2,1)));
        assertEquals(2,Problems.answer("gap-inversion",List.of(3,2,1)));
        assertEquals(2,Problems.answer("run-prime",List.of(0,2,7,-3,5)));
        assertEquals(4,Problems.answer("missing",List.of(2,1,-1,3)));
    }
}
