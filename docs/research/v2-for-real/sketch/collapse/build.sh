#!/bin/bash
cd "$(dirname "$0")" && exec clang++ -std=c++17 -O3 -mcpu=native -Wall -DACCELERATE_NEW_LAPACK -o "${1:-stand}" src/main.cpp -framework Accelerate
