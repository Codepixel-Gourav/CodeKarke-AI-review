package com.codekarke.learning;

import java.util.*;
import java.util.function.*;
import java.util.stream.IntStream;

/** Reference implementations for small integer arrays. All answers fit in a signed int. */
final class Problems {
    record Description(String id,String group,String title,String prompt,String example) {}
    private static final Map<String,ToIntFunction<int[]>> solvers = new LinkedHashMap<>();
    static final List<Description> catalog = new ArrayList<>();

    static int answer(String id,List<Integer> values) {
        return solvers.get(id).applyAsInt(values.stream().mapToInt(Integer::intValue).toArray());
    }
    static boolean has(String id) { return id!=null && solvers.containsKey(id); }

    private static void add(String id,String group,String title,String prompt,ToIntFunction<int[]> solve) {
        if (id.length()>32 || solvers.putIfAbsent(id,solve)!=null) throw new IllegalStateException(id);
        int[] sample={4,-1,2,2,0,-3,5};
        catalog.add(new Description(id,group,title,prompt,Arrays.toString(sample)+" → "+solve.applyAsInt(sample)));
    }

    private static void basic(String id,String title,String prompt,ToIntFunction<int[]> solve) {
        add(id,"Fundamentals",title,prompt,solve);
    }

    private static int run(int[] a,IntPredicate matches) {
        int best=0,current=0;
        for(int v:a) {
            current=matches.test(v)?current+1:0;
            best=Math.max(best,current);
        }
        return best;
    }

    private static Map<Integer,Integer> frequencies(int[] a) {
        Map<Integer,Integer> counts=new TreeMap<>();
        for(int value:a) counts.merge(value,1,Integer::sum);
        return counts;
    }

    private static void filter(String id,String label,IntPredicate matches) {
        add("count-"+id,"Filtering","Count · "+label,"Count entries that are "+label+".",
            a->(int)Arrays.stream(a).filter(matches).count());
        add("sum-"+id,"Filtering","Sum · "+label,"Add all entries that are "+label+".",
            a->Arrays.stream(a).filter(matches).sum());
        add("run-"+id,"Runs","Longest · "+label,"Return the length of the longest consecutive block of entries that are "+label+".",
            a->run(a,matches));
    }

    private static void pair(String id,String label,BiPredicate<Integer,Integer> matches) {
        String condition="pairs of indices i < j where "+label+".";
        add("pair-"+id,"Pairs","Pair count · "+label,"Count "+condition,a->{
            int count=0;
            for(int j=1;j<a.length;j++) for(int i=0;i<j;i++) if(matches.test(a[i],a[j])) count++;
            return count;
        });
        add("gap-"+id,"Pairs","Max distance · "+label,"Return the largest j − i among "+condition+" Return 0 if none.",a->{
            int best=0;
            for(int j=1;j<a.length;j++) for(int i=0;i<j;i++) if(matches.test(a[i],a[j])) best=Math.max(best,j-i);
            return best;
        });
        add("adj-"+id,"Neighbours","Adjacent · "+label,"Count adjacent "+condition+" Overlaps count.",a->{
            int count=0;
            for(int j=1;j<a.length;j++) if(matches.test(a[j-1],a[j])) count++;
            return count;
        });
    }

    private static void segment(String id,String label,BiPredicate<Integer,Integer> matches) {
        for(boolean longest:new boolean[]{false,true}) {
            String action=longest?"Return the maximum length among":"Count";
            add((longest?"long-":"segments-")+id,"Subarrays",(longest?"Longest · ":"Count · ")+label,
                action+" nonempty contiguous subarrays whose "+label+". Overlaps count. Return 0 if none.",a->{
                    int result=0;
                    for(int i=0;i<a.length;i++) {
                        int sum=0;
                        for(int j=i;j<a.length;j++) {
                            sum+=a[j];
                            int len=j-i+1;
                            if(matches.test(sum,len)) result=longest?Math.max(result,len):result+1;
                        }
                    }
                    return result;
                });
        }
    }

    static {
        basic("positive","Positive sum","Sum only numbers above zero.",a->Arrays.stream(a).filter(v->v>0).sum());
        basic("distinct","Distinct values","Count the different integers.",a->(int)Arrays.stream(a).distinct().count());
        basic("streak","Longest run","Find the longest consecutive run of positive numbers.",a->run(a,v->v>0));
        basic("sum","Total","Sum the entries.",a->Arrays.stream(a).sum());
        basic("abs","Absolute total","Sum absolute values.",a->Arrays.stream(a).map(Math::abs).sum());
        basic("squares","Energy","Sum the squares.",a->Arrays.stream(a).map(v->v*v).sum());
        basic("range","Range","Subtract the minimum from the maximum.",a->Arrays.stream(a).max().orElse(0)-Arrays.stream(a).min().orElse(0));
        basic("weighted","Weighted total","Sum each value multiplied by its one-based position.",
            a->IntStream.range(0,a.length).map(i->a[i]*(i+1)).sum());
        basic("alternate","Alternating sum","Starting with plus, alternate adding and subtracting each value.",
            a->IntStream.range(0,a.length).map(i->i%2==0?a[i]:-a[i]).sum());
        basic("second","Second largest","Return the second largest distinct value or 0 if it does not exist.",a->{
            int[] values=Arrays.stream(a).distinct().sorted().toArray();
            return values.length<2?0:values[values.length-2];
        });
        basic("median","Lower median","Sort ascending. Return the middle value, choosing the left middle for even lengths.",
            a->a.length==0?0:Arrays.stream(a).sorted().toArray()[(a.length-1)/2]);
        basic("unique","Singletons","Count values that occur exactly once.",a->Collections.frequency(frequencies(a).values(),1));
        basic("mode","Mode","Return the most frequent value. Choose the smallest on ties.",a->{
            int best=0,count=0;
            for(var e:frequencies(a).entrySet()) if(e.getValue()>count){best=e.getKey();count=e.getValue();}
            return best;
        });
        basic("mirror","Mirror mismatches","Count mismatching symmetric pairs, counting each pair once.",
            a->(int)IntStream.range(0,a.length/2).filter(i->a[i]!=a[a.length-i-1]).count());
        basic("peaks","Strict peaks","Count interior values strictly greater than both immediate neighbours.",
            a->(int)IntStream.range(1,a.length-1).filter(i->a[i]>a[i-1]&&a[i]>a[i+1]).count());
        basic("profit","Best trade","Return the largest later value minus an earlier value, or 0 if no gain is possible.",a->{
            int best=0,min=11;
            for(int n:a){min=Math.min(min,n);best=Math.max(best,n-min);}
            return best;
        });
        basic("balance","Balance points","Count indices where the sum strictly to the left equals the sum strictly to the right.",a->{
            int left=0,right=Arrays.stream(a).sum(),count=0;
            for(int n:a){right-=n;if(left==right)count++;left+=n;}
            return count;
        });
        basic("max-sum","Best segment","Return the highest contiguous sum, allowing the empty segment.",a->{
            int ending=0,best=0;
            for(int n:a){ending=Math.max(0,ending+n);best=Math.max(ending,best);}
            return best;
        });
        basic("missing","First missing","Return the smallest missing positive integer. Return 0 for an empty input.",a->{
            var values=frequencies(a);
            int i=1;
            while(values.containsKey(i))i++;
            return a.length==0?0:i;
        });
        basic("water","Rainwater","Use absolute values as unit-width bar heights. Return trapped rainwater.",a->{
            int total=0,left=0,right=0,i=0,j=a.length-1;
            while(i<=j) {
                if(left<=right){int h=Math.abs(a[i++]);left=Math.max(left,h);total+=left-h;}
                else {int h=Math.abs(a[j--]);right=Math.max(right,h);total+=right-h;}
            }
            return total;
        });
        filter("negative","negative",v->v<0);
        filter("even","even",v->v%2==0);
        filter("odd","odd",v->v%2!=0);
        filter("three","divisible by 3",v->v%3==0);
        filter("prime","positive primes",Set.of(2,3,5,7)::contains);
        filter("square","perfect squares including 0",Set.of(0,1,4,9)::contains);
        filter("large","at least 5 in absolute value",v->Math.abs(v)>=5);
        filter("small","between −2 and 2 inclusive",v->Math.abs(v)<=2);
        filter("pow2","positive powers of two including 1",v->v>0&&(v&(v-1))==0);
        filter("nonzero","nonzero",v->v!=0);
        pair("equal","a[i] = a[j]",Integer::equals);
        pair("less","a[i] < a[j]",(x,y)->x<y);
        pair("inversion","a[i] > a[j]",(x,y)->x>y);
        pair("zero","the sum is zero",(x,y)->x+y==0);
        pair("twice","a[j] = 2 × a[i]",(x,y)->y==2*x);
        pair("one","the absolute difference is 1",(x,y)->Math.abs(x-y)==1);
        pair("parity","the sum is even",(x,y)->(x+y)%2==0);
        pair("sign","the product is negative",(x,y)->x*y<0);
        pair("five","the sum is divisible by 5",(x,y)->(x+y)%5==0);
        pair("magnitude","|a[i]| < |a[j]|",(x,y)->Math.abs(x)<Math.abs(y));
        pair("multiple","a[i] is nonzero and divides a[j]",(x,y)->x!=0&&y%x==0);
        pair("six","the product equals 6",(x,y)->x*y==6);
        segment("zero","sum is zero",(s,n)->s==0);
        segment("positive","sum is positive",(s,n)->s>0);
        segment("negative","sum is negative",(s,n)->s<0);
        segment("average","average is exactly 2",(s,n)->s==2*n);
        segment("odd","sum is odd",(s,n)->s%2!=0);
        segment("divisible","sum is divisible by 4",(s,n)->s%4==0);
        segment("length","sum equals length",(s,n)->s.intValue()==n.intValue());
        segment("bounded","sum lies between −3 and 3 inclusive",(s,n)->Math.abs(s)<=3);
        segment("integer","average is an integer",(s,n)->s%n==0);
        segment("target","sum equals 7",(s,n)->s==7);
    }
}
