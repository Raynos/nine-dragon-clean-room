#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdlib>
#include <fstream>
#include <iostream>
#include <type_traits>
#include <vector>
int main(){
 volatile double dets[]={0.1,0.53,0.9,1.1,-.1,-.53,-.9,-1.1};
 std::cout<<std::boolalpha<<"unqualified returns int: "<<std::is_same<decltype(abs(0.8)),int>::value<<"\n";
 for(double d:dets)std::cout<<d<<" old_drop="<<(abs(d)<1e-7)<<" correct_drop="<<(std::abs(d)<1e-7)<<"\n";
}
